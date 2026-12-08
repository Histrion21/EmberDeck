export function forecastStart(times:string[],locationTime:string):number {
  return Math.max(0,times.findIndex(time=>time>=locationTime));
}
