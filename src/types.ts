export type CarCategory = 'IOT' | 'POI' | 'NAVIGATION';

export type WorkspaceView = 'simulator' | 'code' | 'setup';

export type HeadUnitTab = 'counter' | 'website';

export type VehicleState = 'parked' | 'driving';

export type DisplayAspect = 'widescreen' | 'standard';

export interface AppConfig {
  appName: string;
  packageId: string;
  counterLabel: string;
  stepSize: 1 | 5 | 10;
  allowNegative: boolean;
  targetGoal: number | null;
  websiteTitle: string;
  websiteUrl: string;
  carCategory: CarCategory;
}

export interface CounterEvent {
  id: string;
  type: 'increment' | 'decrement' | 'reset';
  delta: number;
  previousValue: number;
  newValue: number;
  timestamp: number;
}

export interface GeneratedFile {
  id: string;
  filename: string;
  projectPath: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'yaml' | 'properties' | 'text';
  title: string;
  content: string;
  note: string;
}

export interface SetupStep {
  id: string;
  section: string;
  title: string;
  description: string;
  command?: string;
}
