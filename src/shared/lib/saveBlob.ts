/**
 * 받아 온 파일을 브라우저 다운로드로 저장합니다.
 * 로그인 토큰이 필요한 파일은 링크로 바로 열 수 없어서, 받아 온 뒤 임시 주소를 만들어 내려받습니다.
 */
export const saveBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // 클릭 직후 바로 지우면 일부 브라우저에서 다운로드가 시작되지 않아 조금 뒤에 정리합니다.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
