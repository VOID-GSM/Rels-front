import { useMutation } from "@tanstack/react-query";
import { post } from "@/shared/api";
import { authUrl } from "@/shared/api/apiUrls";
import type { SocialSignInType, SocialSignupReqType } from "./types";

const socialSignup = (data: SocialSignupReqType): Promise<SocialSignInType> => {
  return post<SocialSignInType, SocialSignupReqType>(authUrl.signup(), data);
};

interface UseSocialSignupOptions {
  onSuccess?: (data: SocialSignInType, variables: SocialSignupReqType) => void;
  onError?: (error: Error) => void;
}

/** Google·카카오 가입 신청. 성공하면 백엔드는 PENDING을 돌려줍니다. */
export const useSocialSignup = (options?: UseSocialSignupOptions) => {
  return useMutation({
    mutationFn: socialSignup,
    onSuccess: (data, variables) => {
      options?.onSuccess?.(data, variables);
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
};
