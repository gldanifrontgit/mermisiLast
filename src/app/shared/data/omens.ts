export interface Omen {
  title: string;
  text: string;
}

export const OMENS: Omen[] = [
  { title: 'ალისფერი ნისლი', text: 'დღეს ელვა ორჯერ დაეცემა ერთსა და იმავე კოშკს. ნუ დადგები მის ძირში.' },
  { title: 'მშიერი ნაკვერჩხალი', text: 'დრაკონები მოუსვენრად არიან. სამჭედლოში ზედმეტი ესენცია დატოვე.' },
  { title: 'ჩუმი ჯაჭვები', text: 'კუნძულები დღეს უჩვეულოდ წყნარად დაცურავენ — კარგი დღეა მოგზაურობისთვის.' },
  { title: 'სპილენძის ზარი', text: 'ციტადელის ზარი შუაღამისას დარეკავს. ვინც მას გაიგონებს, ახალ რუნას ისწავლის.' },
  { title: 'ბნელი მთვარე', text: 'მთვარე ნახევრად დამალულია. სიცარიელის შელოცვები დღეს ძლიერია.' },
  { title: 'ნაცრის ქარი', text: 'ველებიდან ნაცარი ამოდის. ბაზარზე ვაჭრები ფასებს გაზრდიან.' },
  { title: 'ცისფერი ძარღვები', text: 'მილებში ელვა სწრაფად მიედინება. ალქიმიკოსები ამ დღეს იღბლიანად თვლიან.' },
];

export function omenOfTheDay(date = new Date()): Omen {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86400000);
  return OMENS[day % OMENS.length];
}

const PHASES = ['ახალი მთვარე', 'მზარდი ნამგალი', 'პირველი მეოთხედი', 'მზარდი მთვარე', 'სავსე მთვარე', 'კლებადი მთვარე', 'ბოლო მეოთხედი', 'კლებადი ნამგალი'];

export function moonPhase(date = new Date()): { index: number; label: string } {
  const synodic = 29.530588853;
  const known = Date.UTC(2000, 0, 6, 18, 14);
  const days = (date.getTime() - known) / 86400000;
  const age = ((days % synodic) + synodic) % synodic;
  const index = Math.round((age / synodic) * 8) % 8;
  return { index, label: PHASES[index] };
}
