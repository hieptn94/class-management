export interface IElectronAPI {}

declare global {
  interface Window {
    api: IElectronAPI
  }
}
