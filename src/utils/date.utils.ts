// src/utils/date.utils.ts
export function getCurrentDateInfo(): string {
  const now = new Date();
  const days = [
    'Chủ Nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy',
  ];
  const dayOfWeek = days[now.getDay()];
  const day = now.getDate();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const dd = day < 10 ? `0${day}` : day;
  const mm = month < 10 ? `0${month}` : month;
  return `${dayOfWeek}, ${dd}/${mm}/${year}`;
}
