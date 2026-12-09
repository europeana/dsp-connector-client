import { DataAddress } from "./data-address";
import { JsonLdIdNode, JsonLdNode } from "./jsonld";

export interface Asset extends JsonLdIdNode {
  properties: AssetProperties;
  privateProperties?: AssetProperties;
  dataAddress?: DataAddress;
  dataplaneMetadata?: DataplaneMetadata;
  distribution?: AssetDistribution | AssetDistribution[];
}

export interface AssetDistribution extends JsonLdNode {
  "@id"?: string;
  "@type"?: string;
  properties?: AssetProperties;
  dataAddress?: DataAddress;
  [key: string]: unknown;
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
  distribution?: AssetDistribution[];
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
