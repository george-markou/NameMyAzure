Upstream Azure naming data changed (fetched 2026-12-06T18:26:38.742Z).

### Private DNS zones (Microsoft Learn)
**Added (26)**
- Azure HDInsight / gateway headnode (Commercial): privatelink.azurehdinsight.net
- Azure Databricks / databricks_ui_api browser_authentication (Commercial): privatelink.azuredatabricks.net
- Azure Media Services / keydelivery liveevent streamingendpoint (Commercial): privatelink.media.azure.net
- Storage account / blob blob_secondary (Commercial): privatelink.blob.core.windows.net
- Storage account / table table_secondary (Commercial): privatelink.table.core.windows.net
- Storage account / queue queue_secondary (Commercial): privatelink.queue.core.windows.net
- Storage account / web web_secondary (Commercial): privatelink.web.core.windows.net
- Azure Data Lake File System Gen2 / dfs dfs_secondary (Commercial): privatelink.dfs.core.windows.net
- Azure HDInsight (Microsoft.HDInsight) / gateway headnode (Government): privatelink.azurehdinsight.us
- Azure Databricks / databricks_ui_api browser_authentication (Government): privatelink.databricks.azure.us
- Azure Automation / / Webhook DSCAndHybridWorker (Government): privatelink.azure-automation.us
- Storage account / blob blob_secondary (Government): privatelink.blob.core.usgovcloudapi.net
- Storage account / table table_secondary (Government): privatelink.table.core.usgovcloudapi.net
- Storage account / queue queue_secondary (Government): privatelink.queue.core.usgovcloudapi.net
- Storage account / file file_secondary (Government): privatelink.file.core.usgovcloudapi.net
- Storage account / web web_secondary (Government): privatelink.web.core.usgovcloudapi.net
- Azure Data Lake File System Gen2 / dfs dfs_secondary (Government): privatelink.dfs.core.usgovcloudapi.net
- Azure HDInsight (Microsoft.HDInsight) / gateway headnode (China): privatelink.azurehdinsight.cn
- Azure Virtual Desktop / feed connection (China): privatelink.wvd.azure.cn
- Azure Automation / / Webhook DSCAndHybridWorker (China): privatelink.azure-automation.cn
- Storage account / blob blob_secondary (China): privatelink.blob.core.chinacloudapi.cn
- Storage account / table table_secondary (China): privatelink.table.core.chinacloudapi.cn
- Storage account / queue queue_secondary (China): privatelink.queue.core.chinacloudapi.cn
- Storage account / file file_secondary (China): privatelink.file.core.chinacloudapi.cn
- Storage account / web web_secondary (China): privatelink.web.core.chinacloudapi.cn
- Azure Data Lake File System Gen2 / dfs dfs_secondary (China): privatelink.dfs.core.chinacloudapi.cn
**Removed (26)**
- Azure HDInsight / gateway </br> headnode (Commercial): privatelink.azurehdinsight.net
- Azure Databricks / databricks_ui_api </br> browser_authentication (Commercial): privatelink.azuredatabricks.net
- Azure Media Services / keydelivery </br> liveevent </br> streamingendpoint (Commercial): privatelink.media.azure.net
- Storage account / blob </br> blob_secondary (Commercial): privatelink.blob.core.windows.net
- Storage account / table </br> table_secondary (Commercial): privatelink.table.core.windows.net
- Storage account / queue </br> queue_secondary (Commercial): privatelink.queue.core.windows.net
- Storage account / web </br> web_secondary (Commercial): privatelink.web.core.windows.net
- Azure Data Lake File System Gen2 / dfs </br> dfs_secondary (Commercial): privatelink.dfs.core.windows.net
- Azure HDInsight (Microsoft.HDInsight) / gateway </br> headnode (Government): privatelink.azurehdinsight.us
- Azure Databricks / databricks_ui_api </br> browser_authentication (Government): privatelink.databricks.azure.us
- Azure Automation / / Webhook </br> DSCAndHybridWorker (Government): privatelink.azure-automation.us
- Storage account / blob </br> blob_secondary (Government): privatelink.blob.core.usgovcloudapi.net
- Storage account / table </br> table_secondary (Government): privatelink.table.core.usgovcloudapi.net
- Storage account / queue </br> queue_secondary (Government): privatelink.queue.core.usgovcloudapi.net
- Storage account / file </br> file_secondary (Government): privatelink.file.core.usgovcloudapi.net
- Storage account / web </br> web_secondary (Government): privatelink.web.core.usgovcloudapi.net
- Azure Data Lake File System Gen2 / dfs </br> dfs_secondary (Government): privatelink.dfs.core.usgovcloudapi.net
- Azure HDInsight (Microsoft.HDInsight) / gateway </br> headnode (China): privatelink.azurehdinsight.cn
- Azure Virtual Desktop / feed </br> connection (China): privatelink.wvd.azure.cn
- Azure Automation / / Webhook </br> DSCAndHybridWorker (China): privatelink.azure-automation.cn
- Storage account / blob </br> blob_secondary (China): privatelink.blob.core.chinacloudapi.cn
- Storage account / table </br> table_secondary (China): privatelink.table.core.chinacloudapi.cn
- Storage account / queue </br> queue_secondary (China): privatelink.queue.core.chinacloudapi.cn
- Storage account / file </br> file_secondary (China): privatelink.file.core.chinacloudapi.cn
- Storage account / web </br> web_secondary (China): privatelink.web.core.chinacloudapi.cn
- Azure Data Lake File System Gen2 / dfs </br> dfs_secondary (China): privatelink.dfs.core.chinacloudapi.cn
**Changed (1)**
- Azure Virtual Desktop / feed connection (Government): privatelink.wvd.azure.us → privatelink.wvd.azure.us

Check the deck's own codes and examples on the Examples page before merging: `npm run check-examples`.

## Convention check
2 example name(s) break a rule in the current upstream data:
- `osdisk-vmerpdb001` (OS disk): Azure Naming Tool: doesn't match ^[a-zA-Z0-9_]{1,80}$ (Alphanumerics and underscores.)
- `disk-vmerpdb001-00` (Data disk): Azure Naming Tool: doesn't match ^[a-zA-Z0-9_]{1,80}$ (Alphanumerics and underscores.)

Convention region codes that match neither the Naming Tool nor the Backup geo-code list:
- `weu` West Europe: Naming Tool `euw`, Backup `we`
- `neu` North Europe: Naming Tool `eun`, Backup `ne`
