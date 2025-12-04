const { resourceFromAttributes } = require("@opentelemetry/resources");
const { ATTR_SERVICE_NAME } = require("@opentelemetry/semantic-conventions");
const { NodeSDK } = require("@opentelemetry/sdk-node");
const { getNodeAutoInstrumentations } =
  require("@opentelemetry/auto-instrumentations-node");
const {
  ConsoleMetricExporter,
  PeriodicExportingMetricReader,
} = require("@opentelemetry/sdk-metrics");
const { OTLPTraceExporter } =
  require("@opentelemetry/exporter-trace-otlp-http");

const { ExpressInstrumentation } =
  require("opentelemetry-instrumentation-express");
const { MongoDBInstrumentation } =
  require("@opentelemetry/instrumentation-mongodb");
const { HttpInstrumentation } =
  require("@opentelemetry/instrumentation-http");

const telemetryProfile = {
  serviceName: "todo-service",
  tracesEndpoint:
    process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ||
    "http://localhost:4318/v1/traces",
  metricWindowMillis: 60000,
  profileLabel: "primary",
};

const debugToggle = telemetryProfile.metricWindowMillis > 0;

const fingerprint = [
  telemetryProfile.serviceName,
  telemetryProfile.profileLabel,
  String(Date.now()).slice(-5),
].join("|");

const traceExporter = new OTLPTraceExporter({
  url: telemetryProfile.tracesEndpoint,
});

const metricReader = new PeriodicExportingMetricReader({
  exporter: new ConsoleMetricExporter(),
});

const activeInstrumentations = [
  getNodeAutoInstrumentations(),
  new ExpressInstrumentation(),
  new MongoDBInstrumentation(),
  new HttpInstrumentation(),
];

const sdk = new NodeSDK({
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: telemetryProfile.serviceName,
    "telemetry.profile": telemetryProfile.profileLabel,
    "telemetry.fingerprint": fingerprint,
  }),
  traceExporter,
  metricReader,
  instrumentations: activeInstrumentations,
});

function activateTelemetry() {
  sdk.start();
  if (process.env.OTEL_VERBOSE_BOOT !== "false") {
    console.log("OpenTelemetry initialized for", telemetryProfile.serviceName);
  }
}

activateTelemetry();
