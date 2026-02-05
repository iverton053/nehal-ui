// Global type declarations

declare global {
  interface Window {
    JSZip?: {
      new (): JSZipInstance;
    };
    jspdf?: {
      jsPDF: new () => JsPDFInstance;
    };
  }

  interface JSZipInstance {
    folder(name: string): JSZipFolder | null;
    generateAsync(options: { type: 'blob' }): Promise<Blob>;
  }

  interface JSZipFolder {
    file(name: string, data: string | Blob): void;
  }

  interface JsPDFInstance {
    internal: { pageSize: { height: number; width: number } };
    setFontSize(size: number): void;
    text(text: string, x: number, y: number): void;
    addPage(): void;
    save(filename: string): void;
  }
}

export {};