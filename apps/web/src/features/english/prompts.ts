/** Os assuntos do diário de escrita: perguntas simples em inglês, uma por dia. */
export const WRITING_PROMPTS = [
  'What did you do yesterday? Describe it in detail.',
  'Describe your perfect weekend.',
  'What is your favorite food and why do you like it?',
  'Write about a person who inspires you.',
  'What are your goals for the next six months?',
  'Describe the place where you grew up.',
  'What was the best trip you have ever taken?',
  'Explain your job or your studies to a friend who knows nothing about them.',
  'What technology could you not live without?',
  'Write about a problem you solved recently.',
  'What is your morning routine like?',
  'Describe your best friend and how you met.',
  'What would you do if you won the lottery?',
  'Write about a book, movie or series you enjoyed lately.',
  'What do you like to do when you are stressed?',
  'Describe your house or your room.',
  'What is something new you learned this week?',
  'Write about a mistake that taught you something important.',
  'Where do you see yourself in five years?',
  'What is your favorite season of the year and why?',
  'Describe a typical day at work or at school.',
  'What is a skill you would love to learn?',
  'Write about your favorite childhood memory.',
  'What are the pros and cons of working from home?',
  'Describe your favorite place in your city.',
  'What advice would you give to your younger self?',
  'Write about a tradition in your family.',
  'What does a healthy life mean to you?',
  'Describe a song that makes you feel something special.',
  'What is the most difficult part of learning English for you?',
  'Write about a day when everything went wrong.',
  'What is your dream job and why?',
  'How do you like to spend time with your family?',
  'Describe an app or a tool that makes your life easier.',
  'What would you change about your city?',
  'Write about something you are proud of.',
  'What are you grateful for today?',
  'Describe a meal you cooked or would love to cook.',
  'Write a short message to yourself one year from now.',
  'What would you build if you had one month and no limits?',
] as const;

/** Dias desde 1970 de uma data `YYYY-MM-DD`, sem depender do fuso do navegador. */
function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Math.floor(Date.UTC(year!, month! - 1, day!) / 86_400_000);
}

/** O assunto do dia: o mesmo o dia inteiro e diferente do dia seguinte. */
export function promptOfDay(date: string): string {
  const total = WRITING_PROMPTS.length;
  return WRITING_PROMPTS[((dayNumber(date) % total) + total) % total]!;
}
