import { Module } from "@nestjs/common";

import { ObjectStorageClient } from "./object-storage.client.js";

@Module({
  providers: [ObjectStorageClient],
  exports: [ObjectStorageClient],
})
export class StorageModule {}
