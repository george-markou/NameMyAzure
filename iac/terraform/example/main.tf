# Example: names for a small ERP workload.  terraform init && terraform plan
module "naming" {
  source         = "../naming"
  workload       = "erp"
  environment    = "prd"
  location       = "germanywestcentral"
  instance       = "001"
  resource_types = ["rg", "vnet", "st", "log", "rsv"]
  # data_url     = "https://<your-site>/api/v1/naming-data.json"
}

output "names" {
  value = module.naming.names
}

# In real code:
# resource "azurerm_virtual_network" "main" {
#   name = module.naming.names["vnet"]   # vnet-erp-prd-gwc-001
#   ...
# }
