# Azure naming convention for Terraform (CAF-based).
# Pattern: <type>-<workload>[-<component>]-<environment>-<region>[-<instance>]
#
# Reads naming-data.json bundled with the module by default (reproducible, works offline).
# Set data_url to read the live API instead: <site>/api/v1/naming-data.json

terraform {
  required_version = ">= 1.3"
  required_providers {
    http = {
      source  = "hashicorp/http"
      version = ">= 3.0"
    }
  }
}

variable "workload" {
  type        = string
  description = "Workload or application, e.g. erp."
}

variable "environment" {
  type        = string
  description = "Environment code: prd, uat, tst, dev, sbx, shd or dr."
}

variable "location" {
  type        = string
  description = "Azure location (ARM name such as germanywestcentral, or display name), or 'global'."
}

variable "component" {
  type        = string
  default     = ""
  description = "Optional component, e.g. app, db, web."
}

variable "instance" {
  type        = string
  default     = ""
  description = "Optional instance number, e.g. 001."
}

variable "resource_types" {
  type        = list(string)
  default     = []
  description = "CAF abbreviation keys to name (kv, st, vnet, vm-linux...). Empty means every known type."
}

variable "data_url" {
  type        = string
  default     = ""
  description = "Optional URL of naming-data.json from the API. Empty uses the copy bundled with this module."

  validation {
    condition     = var.data_url == "" || startswith(var.data_url, "https://")
    error_message = "data_url must use https://."
  }
}

data "http" "naming" {
  count = var.data_url == "" ? 0 : 1
  url   = var.data_url
  request_headers = {
    Accept = "application/json"
  }

  lifecycle {
    postcondition {
      condition     = self.status_code == 200 && can(jsondecode(self.response_body).types)
      error_message = "Couldn't read naming data from ${var.data_url} (HTTP ${self.status_code})."
    }
  }
}

locals {
  data     = jsondecode(var.data_url == "" ? file("${path.module}/naming-data.json") : data.http.naming[0].response_body)
  loc      = lower(replace(var.location, " ", ""))
  region   = lookup(local.data.regions, local.loc, local.loc)
  selected = length(var.resource_types) > 0 ? var.resource_types : keys(local.data.types)

  parts = {
    for t in local.selected : t => compact([
      local.data.types[t].abbr, var.workload, var.component, var.environment, local.region, var.instance
    ])
  }
  names = {
    for t, p in local.parts : t => (
      local.data.types[t].dashes ? lower(join("-", p)) : lower(replace(join("", p), "-", ""))
    )
  }
  too_long = {
    for t, n in local.names : t => "${n} is ${length(n)} characters, max ${local.data.types[t].max}"
    if length(n) > local.data.types[t].max
  }
}

check "known_environment" {
  assert {
    condition     = contains(keys(local.data.environments), var.environment)
    error_message = "Environment '${var.environment}' isn't in the convention: ${join(", ", keys(local.data.environments))}."
  }
}

output "names" {
  description = "Map of resource type key to name, e.g. names[\"kv\"]."
  value       = local.names

  precondition {
    # Only enforced for the types you asked for; with resource_types empty, long names are reported in too_long instead.
    condition     = length(var.resource_types) == 0 || length(local.too_long) == 0
    error_message = "Names too long: ${join("; ", values(local.too_long))}"
  }
}

output "too_long" {
  description = "Names over the Azure length limit, with details."
  value       = local.too_long
}

output "region_code" {
  description = "Region code used in the names."
  value       = local.region
}

output "globally_unique" {
  description = "Type keys whose names must be unique across Azure."
  value       = [for t in local.selected : t if local.data.types[t].global]
}
