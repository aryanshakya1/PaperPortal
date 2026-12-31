export type {
  AnalyzeApiError,
  AnalyzeResponse,
  ExperimentClassification,
  NormalizedParameter,
  NormalizedRecognition,
  ParameterKey,
  ParameterSource,
  RawDiagramRecognition,
  RecognitionStatus,
  RecognizedEnvironment,
  RecognizedMeasurement,
  SupportedClassification,
} from "./types";

export {
  SUPPORTED_CLASSIFICATIONS,
  getExperimentTitle,
  isSupportedClassification,
} from "./types";

export {
  normalizeMeasurementUnit,
  type ConversionOutcome,
  type UnitConversionError,
  type UnitConversionResult,
} from "./units";

export { normalizeDiagramRecognition } from "./normalize";

export {
  buildLabTransferQuery,
  parseLabTransferParams,
  type LabSource,
  type ParsedLabTransfer,
} from "./lab-transfer";
