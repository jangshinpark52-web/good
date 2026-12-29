/*
 * 홈페이지 설정 파일
 * ---------------------------------------------------------------
 * 이 파일에서 아래 세 가지만 바꾸면 됩니다. (자세한 방법은 인수인계.md 참고)
 *
 * 1) SHEET_ID        : 구글 시트(DB) 주소 가운데의 긴 ID
 *    예) https://docs.google.com/spreadsheets/d/【여기】/edit
 *    비워 두면 website/data 폴더의 CSV 파일을 대신 읽습니다.
 *
 * 2) NEWS_FOLDER_ID  : 기도편지·소식 PDF를 모아 둔 구글 드라이브 폴더 ID
 * 3) PHOTO_FOLDER_ID : 사역 사진을 모아 둔 구글 드라이브 폴더 ID
 * 4) BOOKS_FOLDER_ID : 책·원고 파일을 모아 둔 구글 드라이브 폴더 ID
 *    예) https://drive.google.com/drive/folders/【여기】
 *    비워 두면 "전체 보기" 링크가 나타나지 않습니다.
 */
window.SITE_CONFIG = {
  SHEET_ID: "1A3RmlZkEkVN_GzpuavouOkofLgHDCrc2tMX-6tmYUo4",
  NEWS_FOLDER_ID: "1YWFATPgSoGBRLMRSLgdAO-VJiciuOHwx",
  PHOTO_FOLDER_ID: "1HJtwaUK7XaevG7fdz2EMmKVofAk0Y1jl",
  // 2026-12-29 홈페이지에서 책을 내림. 다시 올리려면 아래 따옴표 안에 1sN1bg3_CW0tNEtvLGd_pWVtyhL7ttFHx 를 넣으면 됩니다.
  BOOKS_FOLDER_ID: "",

  // 시트 탭 이름 (구글 시트의 탭 이름과 똑같아야 합니다)
  TABS: {
    info: "기본정보",
    ministry: "사역",
    news: "소식",
    prayer: "기도편지",
    photos: "사진"
  }
};
