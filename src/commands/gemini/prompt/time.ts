export function buildTimeRules(currentDateTime: string): string {
  return `Current date and time: ${currentDateTime} (dd/MM/yyyy HH:mm:ss, Asia/Ho_Chi_Minh, UTC+7).
- Treat this as the present moment when interpreting relative dates such as today, yesterday, tomorrow, recent, or latest.
- Use it to judge whether information or search results are current. Do not mention this timestamp unless relevant.`;
}
