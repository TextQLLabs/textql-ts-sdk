# TextqlRpcPublicPatchesFilePatchResponse

## Example Usage

```typescript
import { TextqlRpcPublicPatchesFilePatchResponse } from "@textql/sdk/models";

let value: TextqlRpcPublicPatchesFilePatchResponse = {};
```

## Fields

| Field                                                                          | Type                                                                           | Required                                                                       | Description                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `merged`                                                                       | *boolean*                                                                      | :heavy_minus_sign:                                                             | N/A                                                                            |
| `approvalCount`                                                                | *number*                                                                       | :heavy_minus_sign:                                                             | N/A                                                                            |
| `requiredApprovals`                                                            | *number*                                                                       | :heavy_minus_sign:                                                             | N/A                                                                            |
| `openedForReview`                                                              | *boolean*                                                                      | :heavy_minus_sign:                                                             | opened_for_review: the patch did not land; its Approvers were asked to review. |
| `awaitingRemoteMerge`                                                          | *boolean*                                                                      | :heavy_minus_sign:                                                             | N/A                                                                            |
| `remotePrUrl`                                                                  | *string*                                                                       | :heavy_minus_sign:                                                             | N/A                                                                            |
| `reason`                                                                       | *string*                                                                       | :heavy_minus_sign:                                                             | reason: why the patch did not land, in the approval engine's words.            |