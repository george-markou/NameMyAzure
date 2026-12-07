// Example: names for a small ERP landing zone. Build with: az bicep build --file example.bicep
import { name, nameInfo } from 'naming.bicep'

param location string = 'germanywestcentral'
param workload string = 'erp'
param environment string = 'prd'

output resourceGroup string = name('rg', workload, '', environment, location, '')          // rg-erp-prd-gwc
output vnet string = name('vnet', workload, '', environment, location, '001')              // vnet-erp-prd-gwc-001
output keyVault string = name('kv', 'cnt-${workload}', '', environment, location, '')      // kv-cnt-erp-prd-gwc
output storage string = name('st', 'cnt${workload}', '', environment, location, '001')     // stcnterpprdgwc001
output windowsVm object = nameInfo('vm', workload, 'db', environment, location, '001')     // too long for a Windows host name: fits = false
output drVault string = name('rsv', 'backup', '', 'dr', 'italynorth', '001')                // rsv-backup-dr-itn-001
