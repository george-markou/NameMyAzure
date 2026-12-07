// Azure naming convention for Bicep (CAF-based).
// Pattern: <type>-<workload>[-<component>]-<environment>-<region>[-<instance>]
// Hyphens are dropped automatically for resource types that don't allow them (storage, container registry...).
//
// Usage:
//   import { name } from 'naming/naming.bicep'
//   resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
//     name: name('kv', 'erp', '', 'prd', location, '')         // kv-erp-prd-gwc
//     ...
//   }
//
// naming-data.json sits next to this file and is read at compile time (no network call during deployment).
// Get the current one from <site>/api/v1/naming-data.json. Requires Bicep CLI 0.31 or later.

var data = loadJsonContent('naming-data.json')

@export()
@description('Region code for an ARM location name, e.g. germanywestcentral -> gwc. Unknown locations are returned unchanged.')
func regionCode(location string) string => data.regions[?toLower(replace(location, ' ', ''))] ?? toLower(replace(location, ' ', ''))

@export()
@description('Builds a resource name. type is the CAF abbreviation key (kv, st, vnet, vm-linux...); pass empty strings to leave out component or instance.')
func name(type string, workload string, component string, environment string, location string, instance string) string =>
  data.types[type].dashes
    ? toLower(join(filter([data.types[type].abbr, workload, component, environment, regionCode(location), instance], p => !empty(p)), '-'))
    : toLower(replace(join(filter([data.types[type].abbr, workload, component, environment, regionCode(location), instance], p => !empty(p)), ''), '-', ''))

@export()
@description('Like name(), plus the length limit and whether the name fits, for checks and outputs.')
func nameInfo(type string, workload string, component string, environment string, location string, instance string) object => {
  name: name(type, workload, component, environment, location, instance)
  maxLength: data.types[type].max
  fits: length(name(type, workload, component, environment, location, instance)) <= data.types[type].max
  globallyUnique: data.types[type].global
}

@export()
@description('Environment codes allowed by the convention.')
var environments = data.environments
