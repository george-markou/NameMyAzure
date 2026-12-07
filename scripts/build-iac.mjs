// Writes naming-data.json next to the Bicep and Terraform modules (run after fetch-data).
import { writeFileSync } from "node:fs";
import { namingData } from "../src/lib/api.mjs";

const json = JSON.stringify(namingData(), null, 1) + "\n";
for (const dir of ["iac/bicep", "iac/terraform/naming"]) writeFileSync(new URL(`../${dir}/naming-data.json`, import.meta.url), json);
console.log("naming-data.json written for Bicep and Terraform");
