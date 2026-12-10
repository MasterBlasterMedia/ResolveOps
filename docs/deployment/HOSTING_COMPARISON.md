# Public hosting preparation

Prices checked December 10, 2026; USD unless stated. These are planning estimates, not purchases or guaranteed bills. No hosting resources, DNS changes, or private-network exposure were created.

## Resource basis

On the 500-ticket synthetic dataset, the bounded local test sampled peak memory of 707.4 MiB Java, 86.54 MiB PostgreSQL, 15.83 MiB Nginx, and 8.05 MiB Redis. The sum of per-container peaks is approximately **818 MiB**; peaks need not be simultaneous. Average sampled CPU summed to about **7.02% of one logical CPU**, under at most ten read requests/second. This is not a steady monthly usage forecast. See [measurements and limitations](../qa/PERFORMANCE_ASSESSMENT.md).

Allow headroom for JVM/native memory, database cache, the OS, maintenance, and bursts. Start a self-managed demonstration at **2 vCPU, 4 GiB RAM, 40–80 GiB persistent SSD**, with builds performed in CI. The current production limits total roughly 2.5 GiB; the benchmark did not prove performance on this smaller host. Validate the selected host before promising availability.

## Comparison

| Option | Current cost basis | Fit and operational trade-off |
|---|---|---|
| Render | $25 Java service (1 CPU/2 GB), $7 Nginx service (0.5 CPU/512 MB), $6 entry PostgreSQL, $10 Key Value: **$48/month before storage, bandwidth, and any workspace charges** | Managed services and TLS reduce host administration. Preserve same-origin Nginx routing; use private data endpoints. Adapt service names, credentials/TLS, and port settings; Compose itself is not a Render deployment definition. |
| Railway Hobby | **$5 monthly minimum including $5 usage**. Rates: about $10/GB-month RAM and $20/vCPU-month over 30 days, plus volumes and egress | Usage billing may suit a small always-on demo. A planning allowance of 1 GiB RAM, 0.1 vCPU average, and 5 GB volume is about **$13.5/month before egress**, not a measured bill. Set budgets/alerts; test private DNS, provider Redis settings, volumes, and restore. |
| Existing Proxmox host | Core software has no per-VM purchase price; optional Basic support **€370/socket/year** | A 2-vCPU/4-GiB Linux VM can retain Compose. Hardware, electricity, internet, backups, and operator time still cost money. Isolate it in a VLAN/DMZ; do not forward a home/private network publicly without explicit owner approval. |
| Standard Linux VPS | DigitalOcean example: **$24/month**, 2 vCPU/4 GiB, 80 GiB SSD, 4,000 GiB transfer | Closest fit to the existing Compose deployment and predictable compute pricing. Operator owns OS patching, firewall, TLS renewal, monitoring, backups, and recovery. Offsite backups, domains, taxes, and optional snapshots are additional. |

Render's official compute table verifies the $7/$25 plans; its maintained example verifies the $6 PostgreSQL/$10 Key Value entries. The current pricing page also lists the $10 Key Value tier. Storage is separate, so $48 is a compute subtotal. The measured Java footprint exceeds the 512 MB entry tier. [Render compute sizes](https://render.com/articles/set-up-self-hosted-github-actions-runners-on-render), [official example costs](https://github.com/render-examples/sim-on-render/blob/main/README.md), [Render pricing](https://render.com/pricing).

Railway lists RAM at $0.00000386/GB-second, CPU at $0.00000772/vCPU-second, volume at $0.00000006/GB-second, and egress at $0.05/GB. The estimate uses 2,592,000 seconds, converts 1 GiB to approximately 1.074 GB, and includes 5 GB storage. Usage credits are included in the minimum, not added a second time. Hobby lists up to 5 GB storage; monitor growth and backup capacity. Avoid relying on a sleeping free service for a recruiter demonstration. [Railway pricing](https://railway.com/pricing).

Proxmox provides the core under AGPLv3; optional subscriptions cover support and enterprise updates. The VM's total operating cost depends on existing equipment and connectivity. [Proxmox features/license](https://www.proxmox.com/en/products/proxmox-virtual-environment/features), [subscription prices](https://www.proxmox.com/en/products/proxmox-virtual-environment/pricing). The VPS figures come from the provider's current Basic Droplet table. [DigitalOcean prices](https://www.digitalocean.com/pricing/droplets).

## Recommendation

For this existing architecture, start with the **4-GiB Linux VPS** if the owner accepts basic host administration. It preserves the tested Compose network/storage model, gives predictable cost, and avoids exposing a private home network. Railway is the alternative if reducing host administration is more valuable than a fixed bill. Render offers clearer managed-service separation at a higher starting subtotal. Proxmox is appropriate for private demonstrations now; public access requires an explicitly approved network design.

Proposed public architecture: DNS → HTTPS reverse proxy on ports 80/443 → loopback Nginx → private Java service → private PostgreSQL and Redis. Expose neither Actuator, SSH broadly, nor database ports. Restrict SSH to approved administration access. Use secure cookies; keep the demo synthetic and read-only; keep administrator credentials private.

Before exposure, configure the exact trusted proxy chain. Nginx currently overwrites forwarded identity/protocol headers with its direct peer and scheme. A TLS proxy in front requires allowlisted real-IP handling and a trusted HTTPS scheme; do not simply pass arbitrary client-supplied headers through. Use secret injection, separate migration/runtime database identities, encrypted daily offsite backups, and a tested restore procedure. Set uptime and disk/memory alerts and define an owner for incidents.

CI should produce approved, scanned immutable artifacts after licensing distribution gates are satisfied. Deploy by digest, retain the prior artifact, and rehearse rollback including migration compatibility. Provider backups and local volumes alone are not offsite recovery. A single VPS is not high availability; availability and recovery objectives must reflect that.

Public infrastructure and its security/TLS configuration are **prepared as a recommendation, not deployed or validated**. Reconfirm provider prices and capacity immediately before any approved purchase.
