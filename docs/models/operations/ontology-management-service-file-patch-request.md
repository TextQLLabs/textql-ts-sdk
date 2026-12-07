# OntologyManagementServiceFilePatchRequest

## Example Usage

```typescript
import { OntologyManagementServiceFilePatchRequest } from "@textql/sdk/models/operations";

let value: OntologyManagementServiceFilePatchRequest = {
  body: {},
};
```

## Fields

| Field                                                                                                         | Type                                                                                                          | Required                                                                                                      | Description                                                                                                   |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `connectProtocolVersion`                                                                                      | *"1"*                                                                                                         | :heavy_check_mark:                                                                                            | Define the version of the Connect protocol                                                                    |
| `connectTimeoutMs`                                                                                            | *number*                                                                                                      | :heavy_minus_sign:                                                                                            | N/A                                                                                                           |
| `body`                                                                                                        | [models.TextqlRpcPublicPatchesFilePatchRequest](../../models/textql-rpc-public-patches-file-patch-request.md) | :heavy_check_mark:                                                                                            | N/A                                                                                                           |