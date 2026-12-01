import { DataAddress } from "./data-address";
import { JsonLdIdNode, JsonLdNode } from "./jsonld";

export interface Asset extends JsonLdIdNode {
  properties: AssetProperties;
  privateProperties?: AssetProperties;
  dataAddress?: DataAddress;
  dataplaneMetadata?: DataplaneMetadata;
  //here to add the support for parsing distribution object
  // likely to be different from the Catalog Distribution: https://github.com/europeana/dsp-connector-client/blob/10aef3ecea05f0f3a6caf20cb7645ab90feb4b5d/src/entities/catalog.ts#L49
  //distribution?: AssetDistribution[]; 
}

export interface DataplaneMetadata extends JsonLdNode {
  properties?: AssetProperties;
  labels?: string[];
  profiles?: string[];
}

export interface AssetInput {
  "@type": "Asset" | "CatalogAsset";
  "@id"?: string;
  properties: AssetProperties;
  privateProperties?: AssetProperties;
  dataAddress?: DataAddress;
  dataplaneMetadata?: DataplaneMetadataInput;
}

export interface DataplaneMetadataInput {
  "@type": string;
  properties?: AssetProperties;
  labels?: string[];
  profiles?: string[];
}

export interface AssetProperties {
  [key: string]: string | undefined | any;
}
