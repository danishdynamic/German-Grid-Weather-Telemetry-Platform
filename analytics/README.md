# Quantitative Imbalance & Spread Analytics Engine (`Python` + `NumPy`)

Analytical module modeling 15 minute Germany/Luxembourg (`DE-LU`) balancing price spreads and statistical grid anomalies from SMARD physical residual load deviations.

---

## Folder Structure

```text
analytics/
└── imbalance/
    ├── price_spread.py       # Non linear merit order scarcity & surplus spread estimator (€/MWh)
    ├── anomaly_detection.py  # Rolling z score spike & negative settlement price detector
    └── imbalance_metrics.py  # Batch & micro batch TimescaleDB enrichment runner
```

---

## Methodology

### 1. Residual Load Imbalance (`MWh` & `MW`)
For every 15 minute interval, physical system deviation is computed from SMARD generation and demand telemetry:
* **Actual Residual Load:** `Actual Load (410) − [Wind Onshore (4067) + Wind Offshore (1225) + Solar (4068)]`
* **Forecast Residual Load:** `Forecast Load (411) − Generation Forecast (122)`
* **Centered Net Deviation (`MW`):** `(Actual Residual Load − Forecast Residual Load − Baseline Offset) × 4`
  * **Positive (`> 0 MW`):** Grid is physically short (upward balancing activation / upward price pressure).
  * **Negative (`< 0 MW`):** Grid is physically long (renewable surplus / downward price pressure).

---

### 2. Non Linear Scarcity Spread Curve (`price_spread.py`)

* Combines a linear balancing sensitivity term (`0.025 × MW`) with a quadratic peaking/curtailment term (`0.000015 × MW²`) to reflect steep meritorder curve behavior during large deviations.
* Applies a `1.2×` scarcity multiplier when thermal residual demand exceeds `6,000 MWh` per 15 minute interval.
* Classifies each interval into `SHORT_SCARCITY`, `BALANCED`, or `LONG_SURPLUS`.

---

### 3. Rolling Z Score & Negative Price Alerts (`anomaly_detection.py`)

* Evaluates each interval against a rolling 32 interval (`8-hour`) window of net imbalance observations.
* Triggers `GRID_SHORT_SPIKE` or `GRID_SURPLUS_SPIKE` (`WARNING` at `|z| ≥ 1.8`, `CRITICAL` at `|z| ≥ 2.5`) and `NEGATIVE_PRICE_RISK` whenever estimated settlement prices drop below `0 €/MWh`.
