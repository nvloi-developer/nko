/** Vietnamese name / phone generators for demo students and leads (fictional people). */
import { pick, Rng, weighted } from '../lib/random';

const HO: readonly (readonly [string, number])[] = [
  ['Nguyễn', 31], ['Trần', 11], ['Lê', 9], ['Phạm', 7], ['Hoàng', 5], ['Huỳnh', 4], ['Phan', 4], ['Vũ', 4], ['Võ', 4],
  ['Đặng', 3], ['Bùi', 3], ['Đỗ', 3], ['Hồ', 2], ['Ngô', 2], ['Dương', 2], ['Lý', 1], ['Đinh', 1], ['Trịnh', 1], ['Mai', 1], ['Tô', 1],
];
const DEM_NAM = ['Văn', 'Minh', 'Quốc', 'Đức', 'Hoàng', 'Gia', 'Thành', 'Anh', 'Tuấn', 'Hữu', 'Công', 'Nhật', 'Trung', 'Bảo'];
const DEM_NU = ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Minh', 'Phương', 'Hoài', 'Khánh', 'Bảo', 'Mai', 'Diệu', 'Gia', 'Hà', 'Tường'];
const TEN_NAM = ['Anh', 'Bảo', 'Duy', 'Dũng', 'Đạt', 'Hiếu', 'Hoàng', 'Huy', 'Khang', 'Khoa', 'Long', 'Lâm', 'Nam', 'Nghĩa', 'Phúc', 'Quân', 'Sơn', 'Tài', 'Thắng', 'Trí', 'Tú', 'Tùng', 'Việt', 'Vinh', 'Kiên', 'Hải', 'Phong', 'Thịnh'];
const TEN_NU = ['An', 'Anh', 'Chi', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hằng', 'Hiền', 'Hoa', 'Huyền', 'Lan', 'Linh', 'Ly', 'Mai', 'My', 'Nga', 'Ngân', 'Nhi', 'Nhung', 'Oanh', 'Phương', 'Quỳnh', 'Thảo', 'Trang', 'Trâm', 'Uyên', 'Vy', 'Yến', 'Hương'];

export interface Person { fullName: string; given: string; family: string }

export function vietnameseName(r: Rng): Person {
  const family = weighted(r, HO);
  const female = r() < 0.58; // study-abroad applicants skew female
  const middle = pick(r, female ? DEM_NU : DEM_NAM);
  const given = pick(r, female ? TEN_NU : TEN_NAM);
  return { fullName: `${family} ${middle} ${given}`, given, family };
}

/** Valid Vietnamese mobile prefixes (Viettel, Vinaphone, Mobifone, Vietnamobile). */
const MOBILE_PREFIXES = ['086', '096', '097', '098', '032', '033', '034', '035', '036', '037', '038', '039', '088', '091', '094', '081', '082', '083', '084', '085', '089', '090', '093', '070', '076', '077', '078', '079', '092', '056', '058'];

/** Local format as people type it: "0912 345 678" / "0912345678" / "+84 912 345 678". */
export function vietnamesePhone(r: Rng): { display: string; e164: string } {
  const prefix = pick(r, MOBILE_PREFIXES);
  let rest = '';
  for (let i = 0; i < 7; i++) rest += Math.floor(r() * 10);
  const local = `${prefix}${rest}`;
  const e164 = `+84${local.slice(1)}`;
  const style = r();
  const display = style < 0.5 ? local : style < 0.85 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : `+84 ${local.slice(1, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  return { display, e164 };
}
