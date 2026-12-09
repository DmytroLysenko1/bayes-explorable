from __future__ import annotations

import json
import math
from dataclasses import dataclass, asdict
from pathlib import Path

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "public" / "data"
Z_95 = 1.959964


def logit(probability: float) -> float:
    return math.log(probability / (1 - probability))


@dataclass(frozen=True)
class Source:
    citation: str
    url: str


@dataclass(frozen=True)
class Proportion:
    value: float
    ci_low: float | None
    ci_high: float | None
    observed_n: int

    def effective_n(self) -> int:
        if self.ci_low is None or self.ci_high is None:
            return self.observed_n
        logit_standard_error = (logit(self.ci_high) - logit(self.ci_low)) / (2 * Z_95)
        from_interval = 1 / (self.value * (1 - self.value) * logit_standard_error**2)
        return min(self.observed_n, round(from_interval))

    def validate(self, label: str) -> None:
        if not 0 < self.value < 1:
            raise ValueError(f"{label}: value {self.value} outside (0, 1)")
        if self.ci_low is not None and self.ci_high is not None:
            if not self.ci_low <= self.value <= self.ci_high:
                raise ValueError(f"{label}: value outside its confidence interval")
        if self.observed_n <= 0:
            raise ValueError(f"{label}: observed_n must be positive")

    def to_json(self) -> dict:
        return {
            "value": self.value,
            "ciLow": self.ci_low,
            "ciHigh": self.ci_high,
            "observedN": self.observed_n,
            "effectiveN": self.effective_n(),
        }


@dataclass(frozen=True)
class DiagnosticTest:
    id: str
    name: str
    short_name: str
    condition: str
    sensitivity: Proportion
    specificity: Proportion
    prevalence: float
    prevalence_note: str
    source: Source

    def validate(self) -> None:
        self.sensitivity.validate(f"{self.id}.sensitivity")
        self.specificity.validate(f"{self.id}.specificity")
        if not 0 < self.prevalence < 1:
            raise ValueError(f"{self.id}: prevalence outside (0, 1)")

    def to_json(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "shortName": self.short_name,
            "condition": self.condition,
            "sensitivity": self.sensitivity.to_json(),
            "specificity": self.specificity.to_json(),
            "prevalence": self.prevalence,
            "prevalenceNote": self.prevalence_note,
            "source": asdict(self.source),
        }


COCHRANE_2022 = Source(
    "Dinnes J. et al. Rapid, point-of-care antigen tests for diagnosis of SARS-CoV-2 infection. "
    "Cochrane Database Syst Rev. 2022;7:CD013705.",
    "https://pubmed.ncbi.nlm.nih.gov/35866452/",
)

MAMMOGRAPHY_SCREENS = 1_682_504
MAMMOGRAPHY_CANCERS_PER_1000 = 5.1 + 0.8
MAMMOGRAPHY_CANCERS = round(MAMMOGRAPHY_SCREENS * MAMMOGRAPHY_CANCERS_PER_1000 / 1000)

PCPT_BIOPSIED = 5587
PCPT_CANCERS = 1225

NIPT_AFFECTED = 1963
NIPT_UNAFFECTED = 223_932

NIPT_REFERENCE_AGE = 30


def down_syndrome_prevalence(maternal_age: float) -> float:
    inner = 4.211 / (1 + math.exp(-0.282 * (maternal_age - 37.23)))
    return 1 / (1 + math.exp(7.330 - inner))


TESTS = [
    DiagnosticTest(
        id="covid-symptomatic",
        name="Швидкий антигенний тест на COVID-19 (є симптоми)",
        short_name="COVID, симптоми",
        condition="SARS-CoV-2",
        sensitivity=Proportion(0.730, 0.693, 0.764, 11_662),
        specificity=Proportion(0.991, 0.990, 0.992, 50_574 - 11_662),
        prevalence=0.05,
        prevalence_note="5% — умовна поширеність серед людей із симптомами, того ж порядку, що в сценаріях огляду Cochrane",
        source=COCHRANE_2022,
    ),
    DiagnosticTest(
        id="covid-asymptomatic",
        name="Швидкий антигенний тест на COVID-19 (без симптомів)",
        short_name="COVID, без симпт.",
        condition="SARS-CoV-2",
        sensitivity=Proportion(0.547, 0.477, 0.616, 2_641),
        specificity=Proportion(0.995, 0.994, 0.996, 40_956 - 2_641),
        prevalence=0.005,
        prevalence_note="0,5% — умовна поширеність серед людей без симптомів, як у сценаріях огляду Cochrane",
        source=COCHRANE_2022,
    ),
    DiagnosticTest(
        id="mammography",
        name="Скринінгова цифрова мамографія",
        short_name="Мамографія",
        condition="рак грудної залози",
        sensitivity=Proportion(0.869, 0.863, 0.876, MAMMOGRAPHY_CANCERS),
        specificity=Proportion(0.889, 0.888, 0.889, MAMMOGRAPHY_SCREENS - MAMMOGRAPHY_CANCERS),
        prevalence=MAMMOGRAPHY_CANCERS_PER_1000 / 1000,
        prevalence_note="5,9 на 1000 обстежень — виявлені (5,1) плюс пропущені (0,8) раки в BCSC",
        source=Source(
            "Lehman C.D. et al. National Performance Benchmarks for Modern Screening Digital Mammography: "
            "Update from the Breast Cancer Surveillance Consortium. Radiology. 2017;283(1):49–58.",
            "https://pubmed.ncbi.nlm.nih.gov/27918707/",
        ),
    ),
    DiagnosticTest(
        id="psa",
        name="ПСА ≥ 4,1 нг/мл",
        short_name="ПСА",
        condition="рак передміхурової залози",
        sensitivity=Proportion(0.205, None, None, PCPT_CANCERS),
        specificity=Proportion(0.938, None, None, PCPT_BIOPSIED - PCPT_CANCERS),
        prevalence=PCPT_CANCERS / PCPT_BIOPSIED,
        prevalence_note="21,9% — частка раку серед чоловіків 55+ з початковим ПСА ≤ 3,0 нг/мл і нормальним пальцевим обстеженням (група плацебо PCPT), яким зробили біопсію",
        source=Source(
            "Thompson I.M. et al. Operating characteristics of prostate-specific antigen in men with an "
            "initial PSA level of 3.0 ng/ml or lower. JAMA. 2005;294(1):66–70.",
            "https://pubmed.ncbi.nlm.nih.gov/15998892/",
        ),
    ),
    DiagnosticTest(
        id="nipt",
        name="Неінвазивний пренатальний тест (cfDNA)",
        short_name="НІПТ",
        condition="синдром Дауна (трисомія 21)",
        sensitivity=Proportion(0.997, 0.991, 0.999, NIPT_AFFECTED),
        specificity=Proportion(1 - 0.0004, 1 - 0.0007, 1 - 0.0002, NIPT_UNAFFECTED),
        prevalence=down_syndrome_prevalence(NIPT_REFERENCE_AGE),
        prevalence_note=f"поширеність серед живонароджених для матері {NIPT_REFERENCE_AGE} років за моделлю Morris et al. (2002); на час тесту (I триместр) вона ще приблизно на 30% вища",
        source=Source(
            "Gil M.M. et al. Analysis of cell-free DNA in maternal blood in screening for aneuploidies: "
            "updated meta-analysis. Ultrasound Obstet Gynecol. 2017;50(3):302–314.",
            "https://pubmed.ncbi.nlm.nih.gov/28397325/",
        ),
    ),
]

AGE_SOURCE = Source(
    "Morris J.K., Mutton D.E., Alberman E. Revised estimates of the maternal age specific live birth "
    "prevalence of Down's syndrome. J Med Screen. 2002;9(1):2–6.",
    "https://pubmed.ncbi.nlm.nih.gov/11943789/",
)
AGE_RANGE = range(18, 49)


def prevalence_by_age() -> dict:
    return {
        "condition": "синдром Дауна (трисомія 21)",
        "testId": "nipt",
        "source": asdict(AGE_SOURCE),
        "rows": [
            {"age": age, "prevalence": round(down_syndrome_prevalence(age), 7)}
            for age in AGE_RANGE
        ],
    }


def write_json(name: str, payload: dict) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUTPUT_DIR / name
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {path.relative_to(OUTPUT_DIR.parent.parent)}")


def main() -> None:
    for test in TESTS:
        test.validate()
    write_json("tests.json", {"tests": [test.to_json() for test in TESTS]})
    write_json("prevalence_by_age.json", prevalence_by_age())


if __name__ == "__main__":
    main()
