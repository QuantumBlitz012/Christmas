const FORTUNES = [
  'In 2027, something you quietly gave up on will find its way back to you.',
  'A conversation you nearly avoid in 2027 will turn out to be the one you needed.',
  '2027 will hand you a fresh page. You already know the first line.',
  'Someone will say "you changed things for me" in 2027, and they will mean it.',
  'The slow progress nobody noticed will become impossible to miss in 2027.',
  'In 2027, you will laugh so hard in an ordinary place that it becomes a favourite one.',
  'A door you stopped knocking on will open from the other side in 2027.',
  '2027 will teach you that rest was part of the work all along.',
  'You will be braver in 2027 than you are planning to be.',
  'An old friendship will feel brand new before 2027 is over.',
  'In 2027, you will outgrow a worry you have carried for years.',
  'The thing you make just for yourself in 2027 will matter to someone else too.',
  '2027 has a morning in it that you will remember for the rest of your life.',
  'You will say no to something in 2027, and it will make room for a wonderful yes.',
  'A small habit you start in 2027 will quietly change everything around it.',
  'In 2027, home will feel closer than it has in a long time.',
  'You will surprise yourself in 2027, and then you will do it again.',
  'Kindness you have forgotten giving will return to you in 2027, right on time.',
  '2027 will meet you exactly where you are, and walk with you from there.',
  'This time next year, you will be proud of a choice you have not made yet.',
];

export const randomFortune = () => FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
