import { normalizeVnPhone } from './phone';

describe('normalizeVnPhone', () => {
  it.each([
    ['0899666898', '+84899666898'],
    ['0987654321', '+84987654321'],
    ['+84899666898', '+84899666898'],
    ['84899666898', '+84899666898'],
    ['0 899 666 898', '+84899666898'],
    ['+84 (89) 9666-898', '+84899666898'],
    ['0399999999', '+84399999999'],
    ['0599999999', '+84599999999'],
    ['0799999999', '+84799999999'],
  ])('chuẩn hóa %s → %s', (input, expected) => {
    expect(normalizeVnPhone(input)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    '',
    '1234',
    '0123456789',           // đầu số 1 không hợp lệ
    '0299666898',           // đầu số 2 không hợp lệ
    '0489966689',           // đầu số 4 không hợp lệ
    '0699666898',           // đầu số 6 không hợp lệ
    '089966689',            // thiếu 1 số
    '08996668988',          // thừa 1 số
    'abc',
    '+1234567890',          // số nước ngoài
  ])('trả null cho input không hợp lệ: %s', (input) => {
    expect(normalizeVnPhone(input as string)).toBeNull();
  });
});
