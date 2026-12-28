import { PRIVATE_LECTURE_RULES } from "@/constants/lecture";

/** 사설 강연은 학생회가 걸러 주지 않아서, 양식을 쓰기 전에 규칙을 먼저 보여 줍니다. */
export default function PrivateLectureRules() {
  return (
    <section className="rounded-xl bg-main-soft px-4 py-3.5 text-sm leading-relaxed text-gray-700">
      <h2 className="font-bold text-gray-900">
        사설 강연을 열기 전에 확인해 주세요
      </h2>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        {PRIVATE_LECTURE_RULES.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
    </section>
  );
}

/** 개설 버튼 바로 위에 두는 동의 칸. 체크해야 개설 버튼이 열립니다. */
export function PrivateLectureAgreement({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-gray-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="focusable mt-1 size-4 shrink-0 accent-main"
      />
      <span>
        사설 강연 안내를 모두 읽었고, 규칙을 지키는 데 동의합니다. (필수)
      </span>
    </label>
  );
}
