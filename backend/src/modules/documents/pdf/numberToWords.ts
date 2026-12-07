const ONES = [
  '',
  'One ',
  'Two ',
  'Three ',
  'Four ',
  'Five ',
  'Six ',
  'Seven ',
  'Eight ',
  'Nine ',
  'Ten ',
  'Eleven ',
  'Twelve ',
  'Thirteen ',
  'Fourteen ',
  'Fifteen ',
  'Sixteen ',
  'Seventeen ',
  'Eighteen ',
  'Nineteen ',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function inWords(n: number): string {
  let str = '';
  if (n > 9999999) {
    str += inWords(Math.floor(n / 10000000)) + 'Crore ';
    n %= 10000000;
  }
  if (n > 99999) {
    str += inWords(Math.floor(n / 100000)) + 'Lakh ';
    n %= 100000;
  }
  if (n > 999) {
    str += inWords(Math.floor(n / 1000)) + 'Thousand ';
    n %= 1000;
  }
  if (n > 99) {
    str += inWords(Math.floor(n / 100)) + 'Hundred ';
    n %= 100;
  }
  if (n > 0) {
    if (n < 20) {
      str += ONES[n];
    } else {
      str += TENS[Math.floor(n / 10)] + ' ';
      if (n % 10 > 0) {
        str += ONES[n % 10];
      }
    }
  }
  return str;
}

export function numberToWords(num: number): string {
  if (num === 0) return 'Rupees Zero Only';
  const wholePart = Math.floor(Math.abs(num));
  const decimalPart = Math.round((Math.abs(num) - wholePart) * 100);
  let result = `Rupees ${inWords(wholePart)}`;
  if (decimalPart > 0) {
    result += `and ${inWords(decimalPart)}Paise `;
  }
  return `${result}Only`.replace(/\s+/g, ' ');
}
