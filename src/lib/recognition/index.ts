export type {
  AnalyzeApiError,
  AnalyzeResponse,
  ExperimentClassification,
  NormalizedParameter,
  NormalizedPendulumParameter,
  NormalizedRecognition,
  NormalizedSpringParameter,
  ParameterKey,
  ParameterSource,
  PendulumParameterKey,
  RawDiagramRecognition,
  RecognitionStatus,
  RecognizedEnvironment,
  RecognizedMeasurement,
  SpringParameterKey,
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
