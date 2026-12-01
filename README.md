
# Europeana DSP Connector Client 👩‍🚀

**An HTTP client for the [EDC Connector](https://github.com) (Node.js & browser), extended by Europeana for DSP / DCAT asset distributions.**

> [!NOTE]
> Forked from [Think-iT-Labs/edc-connector-client](https://github.com) (built with ❤️ at [Think-it](https://think-it.io)).

## Abstract

[**Eclipse Dataspace Components (EDC)**](https://github.com) provides modular components for sovereign, interoperable dataspace participation.

This type-safe library wraps the JSON-LD HTTP APIs of the [**Connector**](https://github.com) and [**Identity Hub**](https://github.com/IdentityHub), adding Europeana DSP extensions (such as multi-distribution DCAT assets) and optional on-demand JSON-LD expansion. It tracks upstream EDC releases and aligns with specs on the [Management API OpenAPI UI](https://github.io).

## Usage

Install via package manager:

```sh
npm install @europeana/dsp-connector-client
# or
yarn add @europeana/dsp-connector-client
```

### With internal context

Instantiate the client via `EdcConnectorClient.Builder`:

```ts
import { EdcConnectorClient } from "@europeana/dsp-connector-client";

const client = new EdcConnectorClient.Builder()
  .authorization("X-Api-Key", "123456")
  .managementUrl("https://example.org")
  .build();
```

The `authorization(key, value)` method sets the HTTP header used to authenticate requests (e.g. `"X-Api-Key"`, `"Authorization"`).

> [!NOTE]
> `apiToken(token)` is deprecated. It is equivalent to calling `.authorization("X-Api-Key", token)`.

At this point, API calls can be made against the configured connector—including Europeana multi-distribution DCAT assets:

```ts
const result = await client.management.assets.create({
  "@type": "Asset",
  properties: {
    name: "Beetles dataset",
    title: "Beetles from the Royal Belgian Institute of Natural Sciences",
  },
  distribution: [
    {
      "@type": "dcat:Distribution",
      "@id": "xml",
      properties: {
        title: "RDF/XML ZIP distribution",
        "dcat:mediaType": "application/rdf+xml",
      },
      dataAddress: {
        "@type": "DataAddress",
        type: "HttpData",
        method: "GET",
        baseUrl: "https://example.org",
      },
    },
  ],
});
```

### Without internal context

A single client instance can communicate with multiple connectors by creating separate contexts and passing the active context to each call.

Instantiate the client directly without the builder:

```ts
import { EdcConnectorClient } from "@europeana/dsp-connector-client";

const client = new EdcConnectorClient();
```

Create context objects via `createContext`:

```ts
import { EdcConnectorClient } from "@europeana/dsp-connector-client";

const context = EdcConnectorClient.createContext({
  authorization: { "X-Api-Key": "123456" },
  addresses: {
    default: "https://example.org",
    management: "https://example.org",
    protocol: "https://example.org",
  },
});
```

Pass the context as the final argument to any API method:

```ts
const result = await client.management.assets.create(
  {
    "@type": "Asset",
    properties: {
      name: "asset name",
      key: "any value",
    },
    dataAddress: {
      name: "An HTTP address",
      baseUrl: "https://example.org",
      type: "HttpData",
      path: "/some-data",
      contentType: "application/json",
      method: "GET",
    },
  },
  context,
);
```


### Management API v5

Management API v5 scopes every resource to a participant context (`/v5/participants/{participantContextId}/...`), so `participantContextId` must be set alongside the API version:

```ts
const client = new EdcConnectorClient.Builder()
  .authorization("Authorization", "Bearer <token>")
  .managementUrl("https://example.org")
  .managementApiVersion("v5")
  .participantContextId("participant-context-id")
  .build();

await client.management.assets.queryAll(); // POST /v5/participants/participant-context-id/assets/request
```

The `participantContextId` can also be passed via `createContext` to address different participants with the same client:

```ts
const context = EdcConnectorClient.createContext({
  addresses: { management: "https://example.org" },
  managementApiVersion: "v5",
  participantContextId: "another-participant-context-id",
});

await client.management.assets.queryAll(undefined, context);
```

Key differences from v4:

- `dataplanes.list()` uses the v5 query endpoint, and `dataplanes.queryAll(query)` is available (v5 only).
- The secrets API does not exist in v5: `secrets` calls fail when the client is configured for v5.

### Customizing the JSON-LD Context

Management request bodies include an `@context` field whose value defaults to a URL array (the management v4 context). When a connector requires a different context value—such as Europeana's DCAT/EDM context—it can be overridden with `managementJsonLdContext`.

The option accepts a plain URL string, an array of URLs, or a full JSON-LD context object:

**Via the builder:**

```ts
import { EdcConnectorClient } from "@europeana/dsp-connector-client";

// string URL
const client = new EdcConnectorClient.Builder()
  .managementUrl("https://example.org")
  .managementJsonLdContext("https://custom.example.com/context/v1")
  .build();

// JSON-LD context object
const client = new EdcConnectorClient.Builder()
  .managementUrl("https://example.org")
  .managementJsonLdContext({ "@vocab": "https://custom.example.com/ns/" })
  .build();

// array of context URLs (e.g. Europeana + EDC management v2)
const client = new EdcConnectorClient.Builder()
  .managementUrl("https://example.org")
  .managementJsonLdContext([
    "https://eanadev.org",
    "https://w3id.org",
  ])
  .build();
```

**Via `createContext`:**

```ts
import { EdcConnectorClient } from "@europeana/dsp-connector-client";

const context = EdcConnectorClient.createContext({
  addresses: { management: "https://example.org" },
  managementJsonLdContext: [
    "https://eanadev.org",
    "https://w3id.org",
  ],
});
```

When `managementJsonLdContext` is set, it takes precedence over the version-based default for every management request made with that client or context.

### Response bodies

Response bodies are returned as plain objects, exactly as the connector sends them: the management API v4 answers with compacted JSON-LD that conforms to its JSON schemas, so properties are read by their compacted term:

```ts
const negotiation = await client.management.contractNegotiations.get("negotiation-id");

negotiation["@id"];               // "negotiation-id"
negotiation.state;                // "FINALIZED"
negotiation.counterPartyAddress;  // "http://provider/api/dsp/2025-1"
```

No JSON-LD processing happens on responses, so no context document is fetched to read them.

#### Expanding responses

When the expanded JSON-LD form is needed (e.g. to work with full IRIs), any response body can be expanded with `client.expand` (or `client.expandArray` for arrays). The result is a `JsonLdObject` that exposes helpers to read values by namespace prefix and term name:

```ts
const negotiation = await client.management.contractNegotiations.get("negotiation-id");
const expanded = await client.expand(negotiation);

expanded["@id"];                            // "negotiation-id"
expanded.mandatoryValue("edc", "state");    // "FINALIZED"
expanded.array("edc", "callbackAddresses"); // JsonLdObject[]
```

A custom class extending `JsonLdObject` can be passed as a second argument: `client.expand(body, () => new MyClass())`.

> [!NOTE]
> Expansion relies on [`jsonld`](https://github.com/digitalbazaar/jsonld.js), which is affected by a [context cache bug](https://github.com/digitalbazaar/jsonld.js/issues/537): expanding documents whose type-scoped contexts `@import` the same context (e.g. `ContractNegotiation` and `ContractAgreement`) in the same runtime can drop properties. Prefer reading the response bodies directly.

#### Migrating from `@think-it-labs/edc-connector-client` <= 0.11.x

Response entities are TypeScript interfaces describing the compacted JSON, instead of classes reading expanded JSON-LD. Most former getters share the same name as the JSON term (`negotiation.state`, `asset.properties`, `agreement.assetId`, etc.) and continue working.

Getters whose name differs from the JSON term are kept as deprecated accessors and will be removed in a future release:

| <= 0.11.x              | Now                              |
|------------------------|----------------------------------|
| `entity.id`            | `entity["@id"]`                  |
| `catalog.datasets`     | `catalog.dataset ?? []`          |
| `dataset.offers`       | `dataset.hasPolicy`              |
| `policy.permissions`   | `policy.permission ?? []`        |
| `policy.prohibitions`  | `policy.prohibition ?? []`       |
| `policy.obligations`  | `policy.obligation ?? []`        |

These accessors are non-enumerable (omitted from `JSON.stringify` output and object spreads).

**Breaking changes:**

- Nested objects are plain objects: use `asset.properties.name` instead of `asset.properties.mandatoryValue("edc", "name")`.
- `JsonLdObject` helpers (`mandatoryValue`, `optionalValue`, `nested`, `array`, etc.) are only available on the result of `client.expand(...)`.

### Caching JSON-LD Context Documents

When the client expands JSON-LD documents (see [Expanding responses](#expanding-responses)), it resolves any `@context` URLs using a document loader. Context documents are fetched from the network and then kept in an in-memory cache, so each context URL is only fetched once per client instance; subsequent lookups are served from memory.

If you want to avoid the network fetch entirely (for example in offline environments or tests, or for contexts you already have at hand), you can pre-seed the cache with the context documents. A pre-seeded context is served from memory and is never fetched over the network.

Use `.cachedJsonLdContext(url, document)` on the builder to register a context URL together with its JSON-LD context document:

```ts
import { EdcConnectorClient } from "@europeana/dsp-connector-client";

const europeanaContext = {
  "@context": {
    "edm": "http://europeana.eu",
    "dcat": "https://w3.org",
    "dct": "http://purl.org",
  },
};

const client = new EdcConnectorClient.Builder()
  .authorization("X-Api-Key", "123456")
  .managementUrl("https://example.org")
  .cachedJsonLdContext("https://eanadev.org", europeanaContext)
  .build();
```

Multiple contexts can be cached by chaining the method:

```ts
const client = new EdcConnectorClient.Builder()
  .managementUrl("https://example.org")
  .cachedJsonLdContext("https://eanadev.org", europeanaContext)
  .cachedJsonLdContext("https://w3id.org", managementV2Context)
  .build();
```

Pre-seeded documents take precedence over any network fetch. Context URLs not found in the cache fall back to the default network loader, and their resolved documents are then cached in memory for the lifetime of the client.


### Extending the Client with Custom Controllers

The client can be extended with custom controllers using the `use` method. This feature allows you to add your own functionality while maintaining type safety through the `EdcController` base class. Each custom controller is lazily instantiated when accessed.

```ts
import {
  EdcConnectorClient,
  EdcConnectorClientType,
  EdcController,
} from "@europeana/dsp-connector-client";

// Define your custom controller by extending EdcController
class CustomController extends EdcController {
  constructor(inner: any, context: any) {
    super(inner, context);
  }

  async customMethod() {
    // Your custom implementation
    // You have access to this.inner and this.context
  }
}

// Extend the client with your custom controller
const client = new EdcConnectorClient.Builder()
  .authorization("X-Api-Key", "123456")
  .managementUrl("https://example.org")
  .use("custom", CustomController)
  .build();

// Use your custom controller
await client.custom.customMethod();
```

The `use` method takes two parameters:

1. A string property name used to access your controller on the client instance.
2. A class extending `EdcController`.

The `EdcController` base class provides:

- A standardized constructor signature (`inner`, `context`)
- Access to the client's `inner` HTTP plumbing (`this.inner`)
- Access to the client's `context` configuration (`this.context`)

TypeScript infers your custom controller and its methods automatically. You can also explicitly type an extended client using `EdcConnectorClientType`:

```ts
type MyExtendedClient = EdcConnectorClientType<{
  custom: CustomController;
}>;

const client: MyExtendedClient = new EdcConnectorClient.Builder()
  .use("custom", CustomController)
  .build();
```


## Error handling

All API methods are _type- and error-safe_, meaning arguments are fully typed with [TypeScript](https://www.typescriptlang.org/), and thrown errors are always `EdcConnectorClientError` instances (powered by [`TypedError`](https://github.com/Think-iT-Labs/typed-error)).

```ts
import {
  EdcConnectorClientError,
  EdcConnectorClientErrorType,
} from "@europeana/dsp-connector-client";

try {
  // perform async EdcConnectorClient actions
} catch (error) {
  if (error instanceof EdcConnectorClientError) {
    switch (error.type) {
      case EdcConnectorClientErrorType.Duplicate: {
        // handle duplicate error
        break;
      }

      // ...

      case EdcConnectorClientErrorType.Unknown:
      default: {
        // handle unknown behavior
        break;
      }
    }
  }
}
```

> [!NOTE]
> If you encounter an `Unknown` error, please report it along with steps to reproduce it.

## Development

### Unit tests

Run the offline unit test suite (no Docker required):

```shell
npm run test:unit
```

### Integration tests

`docker compose` is used to run the full integration test environment. It runs two connectors with capabilities described in the [gradle configuration](connector/build.gradle.kts) file:

```shell
docker compose up -d
npm test
```

Please adhere to the [CONTRIBUTING](CONTRIBUTING.md) guidelines when suggesting changes in this repository.

## License

Copyright 2022-2025 Think.iT GmbH.
Modifications Copyright 2026 Europeana Foundation.

Licensed under the [Apache License, Version 2.0](LICENSE). Files in the project
may not be copied, modified, or distributed except according to those terms.
