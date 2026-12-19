---
title: RadioHound
status: past
order: 1
period: Jan–Nov 2026
role: Undergraduate research assistant, Notre Dame Wireless Institute
stack: [Python, Verilog]
links:
  paper: /assets/media/pythonic-hdl-workflows-paper.pdf
  source: https://github.com/mackfound/amaranthHDL-blinky
summary: "Research on RadioHound, a receiver that computes power spectra on a Zynq FPGA. I learned to write FPGA hardware in Python, then built a harness for checking the FPGA's spectrum math against a software reference."
description: "RadioHound: verifying an FPGA spectrum receiver's math against a software reference, plus building FPGA hardware in Python with Amaranth HDL."
detail: high-level
pi_signoff: false
---

## Problem

RadioHound drops raw samples after computing power spectra. That leaves no way to check its arithmetic end to end, so <mark>a wrong scaling constant or averaging count would still look plausible</mark>. I wanted to see if I could trace a spectrum back to a saved block of raw samples, so software could redo the math and compare the two.

## What I built

<mark>I built rh-twin, a Python verification harness for the receiver</mark>. In the fall, it checked whether a spectrum came entirely from a saved block of raw samples, compared it bin by bin against a software reference, and traced any mismatch back to the stage that caused it. Since the hardware can’t capture raw samples and spectra together yet, I tested the harness against an emulator with deliberate faults injected.

Before that, in the spring, I learned Amaranth HDL, a Python library for describing hardware, on an ADALM-PLUTO software-defined radio. My blinker design outputs Verilog, simulates itself to a waveform I inspected in Surfer, and compiles with Icarus Verilog.

## Stack

Amaranth HDL in the spring; Python and NumPy in the fall. Spring used Icarus Verilog and Surfer for simulation and waveforms. Fall added a float64 Welch reference, a fault-injecting emulator, and unit tests. <mark>Every hardware assumption lives as a named constant in a single config file</mark>, so updating a number from the lab is a one-line change.

## Result

<mark>The harness caught and attributed every injected fault across 100 random seeds</mark>. On clean data, it matched the software reference within 3e-8 dB. Checking against the lab’s code turned up three bad assumptions of mine, which I fixed; each would have looked like a hardware bug. The main takeaway is a hardware gap: the receiver still can’t save raw samples and their matching spectra from the same capture. I handed the next step, comparison against the lab’s bit-accurate model and RTL simulation, to the lab with a written guide.
