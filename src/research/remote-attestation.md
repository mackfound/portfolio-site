---
title: Remote attestation on Intel TDX confidential VMs
status: current
order: 1
period: Aug 2026 – present
role: Undergraduate research assistant, Data Security and Privacy Lab
stack: [Intel TDX, Google Cloud Platform, OpenSSL]
summary: "I built a pipeline that collects Intel TDX attestation quotes from confidential VMs on Google Cloud, to study what they reveal."
detail: high-level
pi_signoff: false
---

## Problem

Hardware-encrypted VMs keep memory hidden, even from the cloud provider. Owners don’t trust these VMs with secrets blindly, so they ask the hardware for an attestation quote (a signed proof of what’s running). Those quotes verify the VM, but they also bundle in certificates from the underlying machine. I’m studying what those certificates actually reveal about <mark>where a VM is hosted and who else can learn that information</mark>.

## What I built

I built a Bash pipeline that <mark>launches a confidential VM, pulls a quote, and deletes the VM</mark>. It logs timing for every step and cleans up orphaned instances if a run fails, so batch jobs don’t waste cloud credits. A second mode reboots a running VM to compare quotes from the same instance. Each run verifies that the quote is intact and fresh (not replayed), then writes a row to a CSV for later analysis.

## Stack

Bash and Google Cloud’s CLI drive the pipeline. Inside the VM, <mark>quotes come straight from the Linux kernel</mark>’s built-in attestation subsystem (no vendor SDKs). OpenSSL parses the certificates into the fields recorded in each CSV row.

## Result

<mark>This research is ongoing</mark>, with results and formal write-ups not yet published.
