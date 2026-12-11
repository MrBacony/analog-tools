export interface LibraryGeneratorSchema {
  name: string;
  project: string;
  pages?: boolean;
  api?: boolean;
  contentRoutes?: boolean;
  skipExamples?: boolean;
  componentPrefix?: string;
  patchTailwind?: boolean;
}
