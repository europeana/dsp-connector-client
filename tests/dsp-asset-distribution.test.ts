import nock from "nock";
import { AssetDistribution, EdcConnectorClient } from "../src";

function asDistributionArray(
  dist: AssetDistribution | AssetDistribution[] | undefined,
): AssetDistribution[] {
  if (!dist) {
    return [];
  }
  return Array.isArray(dist) ? dist : [dist];
}

describe("DSP Asset Distribution", () => {
  const managementUrl = "http://connector.test/management";

  const client = new EdcConnectorClient.Builder()
    .managementUrl(managementUrl)
    .managementApiVersion("v4")
    .build();

  beforeEach(() => {
    if (!nock.isActive()) {
      nock.activate();
    }
  });

  afterEach(() => {
    nock.cleanAll();
    nock.restore();
  });

  it("should send and parse multi-distribution Europeana assets", async () => {
    const europeanaPayload = {
      "@id": "europeana-asset-1",
      "@type": "Asset" as const,
      properties: {
        license: { "@id": "CC0" },
        landingPage: "https://europeana.eu",
        type: "Metadata",
        title: "Beetles from the Royal Belgian Institute of Natural Sciences",
        description:
          "Photographs of beetles from the collections of the Royal Belgian Institute of Natural Sciences.",
        publisher: "OpenUp!",
        id: "europeana-asset-1",
      },
      distribution: [
        {
          "@type": "dcat:Distribution",
          "@id": "xml",
          properties: {
            "edc:modified": "2026-06-20T17:54:13.219Z",
            "dcat:packagingFormat": "application/zip",
            title: "RDF/XML ZIP distribution",
            description:
              "A ZIP archive containing a RDF/XML file for each metadata record in the dataset",
            "dcat:mediaType": "application/rdf+xml",
            "dcat:byteSize": 7707570,
          },
          dataAddress: {
            "@type": "DataAddress",
            method: "GET",
            type: "HttpData",
            baseUrl: "https://europeana.eu",
          },
        },
        {
          "@type": "dcat:Distribution",
          "@id": "ttl",
          properties: {
            "edc:modified": "2026-06-20T17:54:13.214Z",
            "dcat:packagingFormat": "application/zip",
            title: "Turtle ZIP distribution",
            description:
              "A ZIP archive containing a Turtle file for each metadata record in the dataset",
            "dcat:mediaType": "text/turtle",
            "dcat:byteSize": 7825717,
          },
          dataAddress: {
            "@type": "DataAddress",
            method: "GET",
            type: "HttpData",
            baseUrl: "https://europeana.eu",
          },
        },
      ],
    };

    const scope = nock("http://connector.test")
      .post("/management/v4/assets", (body) => {
        return (
          body.distribution?.length === 2 &&
          body.distribution.at(0)?.["@id"] === "xml" &&
          body.distribution.at(1)?.["@id"] === "ttl"
        );
      })
      .reply(200, { "@id": "europeana-asset-1" })
      .get("/management/v4/assets/europeana-asset-1")
      .reply(200, {
        ...europeanaPayload,
        "@context": [
          "https://eanadev.org",
          "https://w3id.org",
        ],
      });

    await client.management.assets.create(europeanaPayload);
    const asset = await client.management.assets.get("europeana-asset-1");
    const distributions = asDistributionArray(asset.distribution);

    expect(distributions).toHaveLength(2);
    expect(distributions.at(0)?.["@id"]).toBe("xml");
    expect(distributions.at(0)?.properties?.["title"]).toBe(
      "RDF/XML ZIP distribution",
    );
    expect(distributions.at(0)?.dataAddress?.["baseUrl"]).toBe(
      "https://europeana.eu",
    );
    expect(distributions.at(1)?.["@id"]).toBe("ttl");
    scope.done();
  });

  it("should parse a single compacted distribution object when only one exists", async () => {
    const scope = nock("http://connector.test")
      .get("/management/v4/assets/single-dist-asset")
      .reply(200, {
        "@id": "single-dist-asset",
        "@type": "Asset",
        properties: { name: "Single Distribution Asset" },
        distribution: {
          "@type": "Distribution",
          "@id": "xml",
          properties: { "edc:title": "AndyTestXml_1" },
          dataAddress: {
            "@type": "edc:DataAddress",
            method: "GET",
            "edc:type": "HttpData",
            baseUrl: "http://123.com",
          },
        },
      });

    const asset = await client.management.assets.get("single-dist-asset");
    const distributions = asDistributionArray(asset.distribution);

    expect(distributions).toHaveLength(1);
    expect(distributions.at(0)?.["@id"]).toBe("xml");
    expect(distributions.at(0)?.properties?.["edc:title"]).toBe("AndyTestXml_1");
    scope.done();
  });
});
