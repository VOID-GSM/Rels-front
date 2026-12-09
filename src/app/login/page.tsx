"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { HTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "@/stores/authStore";
import { get } from "@/shared/api";
import { authUrl, authUrls } from "@/shared/api/apiUrls";
import { getOAuthRedirectUri } from "@/shared/lib/getOAuthRedirectUri";
import type { UserInfoType } from "@/entities/auth";

/** 왼쪽에서 5초마다 돌아가는 소개 문구입니다. */
const SLIDES = [
  {
    title: "릴레이 스터디, Rels",
    description:
      "광주소프트웨어마이스터고 학생이 직접 강연을 열고 신청하는 곳입니다.",
  },
  {
    title: "강연 개설",
    description:
      "주제와 장소, 일정, 정원을 정해 등록하면 신청자 명단을 확인할 수 있습니다.",
  },
  {
    title: "강연 신청",
    description: "열려 있는 강연을 둘러보고 신청 마감 시간 전까지 신청합니다.",
  },
];

const SLIDE_INTERVAL = 5000;

type Slide = (typeof SLIDES)[number];

// 점 하나(w-1.5, 6px)와 간격(gap-2, 8px)을 더한 길이. 아래 점 버튼 클래스와 같아야
// 주황 막대가 점 위에 정확히 얹힙니다. 현재 칸(w-10)만 넓고 나머지는 점이라,
// i번째 칸은 왼쪽에서 DOT_STEP × i, 오른쪽에서 DOT_STEP × (남은 점 수) 떨어져 있습니다.
const DOT_STEP = 6 + 8;

// 막대 끝이 목표를 살짝 지나쳤다가 돌아오는 탄성 곡선입니다.
const DOT_EASE = "cubic-bezier(0.34, 1.4, 0.64, 1)";
const DOT_STRETCH_MS = 250;

type SlideDirection = "forward" | "backward";

/**
 * 물방울처럼 움직이게, 가는 쪽 끝이 먼저 다음 점까지 늘어나고 반대쪽 끝이 뒤따라
 * 줄어듭니다. 앞으로 가면 오른쪽 끝이, 뒤로 가면(마지막 → 처음 포함) 왼쪽 끝이 먼저 갑니다.
 */
const getDotTransition = (direction: SlideDirection) => {
  const [lead, trail] =
    direction === "forward" ? ["right", "left"] : ["left", "right"];
  return `${lead} ${DOT_STRETCH_MS}ms ${DOT_EASE}, ${trail} ${DOT_STRETCH_MS}ms ${DOT_EASE} ${DOT_STRETCH_MS}ms`;
};

/**
 * 소개 문구 한 장. 같은 격자 칸에 여러 장을 겹쳐 그립니다.
 * 실제로 읽히는 한 장만 h1을 쓰고, 겹쳐 둔 사본은 제목을 p로 그립니다.
 */
function SlideText({
  slide,
  isHeading = false,
  className = "",
  ...rest
}: {
  slide: Slide;
  isHeading?: boolean;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "className">) {
  const Title = isHeading ? "h1" : "p";

  return (
    <div
      className={`col-start-1 row-start-1 flex flex-col gap-4 ${className}`}
      {...rest}
    >
      <Title className="text-4xl leading-tight font-bold text-gray-900 lg:text-5xl">
        {slide.title}
      </Title>
      <p className="max-w-[26rem] text-base leading-relaxed text-gray-600">
        {slide.description}
      </p>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { initFromSession, clearAuth, setUser } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  // 같은 점을 다시 눌러도 타이머를 처음부터 다시 세려고 올리는 값입니다.
  const [slideCycle, setSlideCycle] = useState(0);
  // 넘어가는 0.5초 동안 왼쪽으로 빠지며 사라지는 직전 문구입니다.
  const [exitingIndex, setExitingIndex] = useState<number | null>(null);
  // 처음 들어올 때는 아래에서 올라오고, 한 번이라도 넘어간 뒤로는 옆에서 들어옵니다.
  // 들어온 뒤에 이 값으로 클래스가 바뀌면 애니메이션이 다시 돌아서 따로 둡니다.
  const [hasSlid, setHasSlid] = useState(false);
  // 주황 막대의 어느 끝이 먼저 갈지 정합니다.
  const [slideDirection, setSlideDirection] =
    useState<SlideDirection>("forward");

  useEffect(() => {
    let isMounted = true;

    // 저장소에 토큰이 남아 있어도 만료됐을 수 있습니다.
    // 검증 없이 홈으로 보내면 만료 토큰일 때 홈과 로그인 사이에 갇히므로
    // /api/auth/me로 확인한 뒤에만 이동합니다.
    const verifySession = async () => {
      const token = initFromSession();

      if (!token) {
        if (isMounted) setIsChecking(false);
        return;
      }

      try {
        const user = await get<UserInfoType>(authUrl.getUserInfo());
        // 이 요청 도중 토큰이 재발급됐을 수 있으므로 token을 다시 쓰지 않습니다.
        // 저장은 인터셉터가 이미 끝냈고, 여기서는 유저 정보만 채웁니다.
        setUser(user);
        router.replace("/");
      } catch {
        clearAuth();
        if (isMounted) setIsChecking(false);
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, [initFromSession, clearAuth, setUser, router]);

  // 슬라이드가 바뀔 때마다(자동이든 클릭이든) 5초를 처음부터 다시 셉니다.
  // 모션을 줄인 사용자에게도 똑같이 넘깁니다.
  useEffect(() => {
    if (isChecking) return;

    const timer = window.setTimeout(() => {
      const next = (slideIndex + 1) % SLIDES.length;
      // 이미 사라지는 중인 문구가 있으면 그대로 마저 사라지게 둡니다.
      setExitingIndex((exiting) => exiting ?? slideIndex);
      setHasSlid(true);
      setSlideDirection(next > slideIndex ? "forward" : "backward");
      setSlideIndex(next);
    }, SLIDE_INTERVAL);

    return () => window.clearTimeout(timer);
  }, [isChecking, slideIndex, slideCycle]);

  const goToSlide = (index: number) => {
    // 지금 보고 있는 점이면 넘기지 않고 타이머만 다시 셉니다.
    if (index !== slideIndex) {
      setExitingIndex((exiting) => exiting ?? slideIndex);
      setHasSlid(true);
      setSlideDirection(index > slideIndex ? "forward" : "backward");
      setSlideIndex(index);
    }
    setSlideCycle((cycle) => cycle + 1);
  };

  const handleLogin = useCallback(() => {
    window.location.href = authUrls.dgStart(getOAuthRedirectUri());
  }, []);

  if (isChecking) {
    return null;
  }

  const slide = SLIDES[slideIndex];

  return (
    <main className="relative min-h-dvh overflow-hidden bg-canvas">
      {/* 배경은 경계선 없이 천천히 움직이는 빛만 깔립니다. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-drift absolute -top-48 -left-40 h-[32rem] w-[32rem] rounded-full bg-main/25 blur-3xl" />
        <div className="animate-drift absolute top-1/4 -right-52 h-[38rem] w-[38rem] rounded-full bg-main-100/45 blur-3xl [animation-delay:-8s]" />
        <div className="animate-drift absolute -bottom-56 left-1/3 h-[30rem] w-[30rem] rounded-full bg-main-soft blur-3xl [animation-delay:-16s]" />
      </div>

      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col justify-center gap-14 px-6 py-16 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-center lg:gap-24 lg:px-10">
        <section className="flex flex-col gap-10">
          <div className="flex items-center gap-2.5">
            <Image
              src="/img/Rels.png"
              alt=""
              width={34}
              height={34}
              priority
              className="rounded-lg"
            />
            <span className="text-lg font-bold text-gray-900">Rels</span>
          </div>

          {/* 모든 장을 한 격자 칸에 겹칩니다. 보이지 않는 사본들이 화면 너비와
            상관없이 가장 긴 문구의 높이를 잡아 둬서, 나가는 문구와 들어오는 문구가
            겹치는 동안에도 아래 점 줄을 밀거나 덮지 않습니다. */}
          <div className="grid lg:min-h-[11rem]">
            {SLIDES.map((item) => (
              <SlideText
                key={item.title}
                slide={item}
                aria-hidden="true"
                className="invisible"
              />
            ))}

            {exitingIndex !== null && (
              <SlideText
                key={`exit-${exitingIndex}`}
                slide={SLIDES[exitingIndex]}
                aria-hidden="true"
                className="animate-slide-out"
                onAnimationEnd={() => setExitingIndex(null)}
              />
            )}

            {/* key가 바뀌면 등장 애니메이션이 다시 돕니다. 넘어갈 때는 앞 문구가
              다 사라진 뒤에 나타나도록 시작을 늦춰 두 문구가 함께 보이지 않습니다. */}
            <SlideText
              key={slideIndex}
              slide={slide}
              isHeading
              className={hasSlid ? "animate-slide-in" : "animate-rise"}
            />
          </div>

          <div className="relative flex w-fit items-center gap-2">
            {/* 주황 막대는 점들 위에 따로 얹어서, 왼쪽 끝과 오른쪽 끝을 따로 움직입니다. */}
            <span
              aria-hidden="true"
              className="slide-indicator pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-main"
              style={{
                left: DOT_STEP * slideIndex,
                right: DOT_STEP * (SLIDES.length - 1 - slideIndex),
                transition: getDotTransition(slideDirection),
              }}
            />
            {SLIDES.map((item, index) => (
              <button
                key={item.title}
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`${index + 1}번째 소개 보기`}
                aria-current={index === slideIndex}
                className="focusable group flex h-4 items-center"
              >
                {/* 현재 칸은 주황 막대가 덮을 자리만 비워 둡니다. */}
                <span
                  className={`block h-1.5 rounded-full ${
                    index === slideIndex
                      ? "w-10"
                      : "w-1.5 bg-gray-900/20 transition-colors group-hover:bg-gray-900/40"
                  }`}
                />
              </button>
            ))}
          </div>
        </section>

        <section className="animate-rise flex w-full max-w-[400px] flex-col gap-7 rounded-3xl bg-surface p-8 shadow-e3 lg:justify-self-end">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold text-gray-900">로그인</h2>
            <p className="text-sm leading-relaxed text-gray-600">
              따로 가입할 필요 없어요.
              <br />
              DataGSM 계정이면 1분도 걸리지 않습니다.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogin}
            className="focusable flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-main text-sm font-semibold text-gray-900 transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-e2"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M0 0V14H10V12H12V10H14V4H12V2H10V0H0ZM4 2H8V4H10V10H8V12H4V2Z"
                fill="currentColor"
              />
            </svg>
            DataGSM 계정으로 로그인
          </button>
        </section>
      </div>
    </main>
  );
}
