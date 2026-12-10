# Predicting Employee Attrition — Techcrush Cohort 9, Group 5_C9

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Trumpibeabuchi/techcrush-c9-group5-attrition/blob/main/notebooks/EMPLOYEE_ATTRITION_PREDICTION.ipynb)

**Notebook:** [`notebooks/EMPLOYEE_ATTRITION_PREDICTION.ipynb`](notebooks/EMPLOYEE_ATTRITION_PREDICTION.ipynb) (view on GitHub)
**Slides:** [interactive presentation](https://trumpibeabuchi.github.io/techcrush-c9-group5-attrition/slides/) (press → to advance) · [PowerPoint](slides/Group5_C9_Employee_Attrition_slides.pptx)

Capstone project for the Techcrush Data Science Bootcamp, Cohort 9 — Case 2: Employee Attrition (classification).

## 1. Problem
Which employees are likely to leave, and what is linked to leaving?
**Who will use this:** HR managers deciding where to focus retention effort.

## 2. Hypotheses (written before analysis)
| # | Hypothesis | Result |
|---|---|---|
| H1 | Employees who work overtime leave more | **Supported**: 30.5% vs 10.4%, about 3× |
| H2 | Lower monthly income is linked to more leaving | **Partly supported**: gap mostly reflects seniority; within level 1, leavers earn ~10% less |
| H3 | Employees in their first 2 years, and younger staff, leave more | **Supported**: 0–2 years 29.8%, age 18–25 35.8% |
| H4 | Low satisfaction / poor work-life balance is linked to more leaving | **Supported**: mainly at the lowest score (up to 31.2%) |
| H5 | Frequent business travel is linked to more leaving | **Supported**: 24.9% vs 8.0% for non-travel |
| H6 | Attrition differs strongly by job role | **Supported**: Sales Representatives 39.8% vs Research Directors 2.5% |
| H7 | Gender and education make little difference (control) | **No difference found, as expected** |

## 3. Dataset
- **Source:** [IBM HR Analytics Employee Attrition & Performance](https://www.kaggle.com/datasets/pavansubhasht/ibm-hr-analytics-attrition-dataset) (Kaggle)
- **File:** [`data/WA_Fn-UseC_-HR-Employee-Attrition.csv`](data/WA_Fn-UseC_-HR-Employee-Attrition.csv) — the notebook loads it directly from this repository, so no upload is needed.
- **Size:** 1,470 employees × 35 columns; 237 (16.1%) left.
- **Note:** fictional data created by IBM data scientists, so findings illustrate the method, not a real company. The 16% is the share of leavers in a snapshot, not an annual turnover rate.

## 4. Team
| Name | GitHub | Contribution |
|---|---|---|
| **Ojukwu Amala Precious** (team lead) | [OJUKWUAMALASOURCE](https://github.com/OJUKWUAMALASOURCE) | **Data cleaning and modelling** (notebook sections 5–9) |
| **Trump Ibeabuchi** | [Trumpibeabuchi](https://github.com/Trumpibeabuchi) | **Exploratory data analysis** (sections 3–4), **slides** |
| **Oyeniyi Oyinloye Mary** | [Oyeniyi-Oyinloye15](https://github.com/Oyeniyi-Oyinloye15) | **Report** |
| Yashim Jehu Gwani | [G-m25](https://github.com/G-m25) | Team member |
| Atama Paul Ogwuche | [PAUL4CHRIST](https://github.com/PAUL4CHRIST) | Team member |
| Esther Godwin Ubokudom | [esthergodwinubokudom-cell](https://github.com/esthergodwinubokudom-cell) | Team member |
| Olabode Bashir Ayinla | [bashyr1](https://github.com/bashyr1) | Team member |
| Aminu Muhammad Sani | | Team member |

## 5. Repository structure
```
data/        raw dataset (CSV)
notebooks/   EMPLOYEE_ATTRITION_PREDICTION.ipynb   the analysis and the models
figures/     charts exported by the notebook, used in the report and slides
slides/      the presentation: index.html (interactive, open in a browser) and a PowerPoint copy
requirements.txt
CHANGELOG.md history of changes to the notebook
```
The last notebook cell saves the trained model as `attrition_model.pkl` in the repository root. It is not committed (see `.gitignore`); Run all recreates it.

## 6. How to run
1. Click the **Open in Colab** badge above.
2. Runtime → Run all. The data loads from this repository automatically. The modelling cross-validation takes a few minutes.
3. Local alternative: `pip install -r requirements.txt`, then open the notebook in Jupyter and run all cells from the repository root.

## 7. Method
1. **Data quality** (notebook section 3): missing values, duplicates (ignoring the ID), value ranges and categories, constant columns, and which column measures pay. Four columns are dropped (three constant, one ID).
2. **Exploratory analysis, one hypothesis at a time** (section 4): each group's **attrition rate** (% who left) is compared with the overall 16.1%. A chi-square test (categories) or Mann-Whitney U test (numbers) checks whether a difference could be chance (p < 0.05).
3. **Modelling** (sections 5–7): 80/20 stratified train/test split; scaling and one-hot encoding inside a pipeline; 8 classifiers compared with repeated 5-fold cross-validation on ROC-AUC, PR-AUC, precision and recall (not accuracy: predicting "everyone stays" is 84% accurate); class weights for the 16% / 84% imbalance (compared with SMOTE); small grid search; the test set used once at the end; cut-off chosen on training data by F2 (recall counts double).
4. **What drives the predictions** (section 8): permutation importance on the test set.

## 8. Results
**Exploratory analysis** (details in the hypothesis table above and in the notebook, section 4.10). Leaving is concentrated in three groups:
1. **Early career:** employees in their first 2 years (29.8% left), aged 18–25 (35.8%) or at job level 1 (26.3%), often Sales Representatives (39.8%) or Laboratory Technicians (23.9%).
2. **Workload:** overtime (30.5% vs 10.4%) and frequent travel (24.9% vs 8.0%), each about 3 times the rate.
3. **Dissatisfaction:** a bottom score (1) on job satisfaction, environment or work-life balance (22.8–31.2%).

Pay matters mainly at entry level. Gender and education make no difference.

**Models** (notebook sections 6–8):
| Model | CV ROC-AUC | CV recall (left) |
|---|---|---|
| **Logistic Regression** (final) | **0.83** | 0.75 |
| AdaBoost | 0.82 | 0.33 |
| Gradient Boosting | 0.81 | 0.34 |
| SVM | 0.81 | 0.61 |
| Random Forest | 0.80 | 0.47 |
| Naive Bayes | 0.75 | 0.77 |
| KNN | 0.74 | 0.03 |
| Decision Tree | 0.66 | 0.52 |

- **Final model: Logistic Regression** with class weights. Best cross-validated ROC-AUC after tuning and the easiest to explain. Test ROC-AUC 0.82 and the best test PR-AUC (0.59 vs 0.16 for random guessing).
- **At the chosen cut-off (0.58)** it flags 65 of 294 test employees and catches **30 of the 47 leavers (64%)**; 46% of flagged employees really leave, about 3 times the 16% base rate.
- **Risk groups:** the highest-risk fifth had 47.5% attrition, the lowest-risk fifth 3.4%.
- **Most important factor: OverTime** (0.10 drop in ROC-AUC, more than 3 times the next), then years since last promotion, number of previous companies, marital status, business travel and job satisfaction.

## 9. Recommendations
For HR managers:
1. **Focus on the first two years** (H3, H6): onboarding, mentoring and early career conversations, starting with Sales Representatives and Laboratory Technicians.
2. **Manage workload** (H1, H5): monitor regular overtime and spread business travel more evenly. Overtime is also the model's strongest signal.
3. **Act on low survey scores** (H4): follow up quickly with anyone who scores 1 on job satisfaction, environment or work-life balance.
4. **Review entry-level pay and promotion, not pay across the board** (H2). Years since last promotion ranks second in the model.
5. **Use the risk score to decide whom to talk to first**, never to make decisions about individuals: 35 of the 65 flagged test employees stayed.

## 10. Limitations
- **Units are not documented, and the data is fictional, so results are compared in relative terms.** No currency is given for income and no unit for distance from home, so findings are stated as percentages or ratios (e.g. "leavers earn X% less"), never in dollars.
- **Associations, not causes.** For example, overtime goes with leaving, but the data cannot show that overtime causes it.
- **A snapshot, not a rate over time.** The 16.1% is the share of leavers in the data, not an annual turnover rate.
- **Some groups are small.** For example, only 5 leavers at job level 4, 52 HR staff and 80 employees with work-life balance 1, so those figures are less reliable.
- **Many tests.** 14 tests were run at the 5% level, so about one could look significant by chance; every result relied on has p below 0.001 (department: 0.0045).
- **Small test set.** Only 47 leavers in the test set, so test scores are noisy; differences of a few hundredths between models should not be over-read.

## 11. Links and sources
- Slides: [interactive presentation](https://trumpibeabuchi.github.io/techcrush-c9-group5-attrition/slides/) (press → to advance) · [PowerPoint](slides/Group5_C9_Employee_Attrition_slides.pptx), with speaker notes
- Dataset: [IBM HR Analytics Employee Attrition & Performance](https://www.kaggle.com/datasets/pavansubhasht/ibm-hr-analytics-attrition-dataset) (Kaggle)
- Libraries: [pandas](https://pandas.pydata.org/docs/), [SciPy](https://docs.scipy.org/doc/scipy/), [scikit-learn](https://scikit-learn.org/stable/) (pipelines, cross-validation, permutation importance), [imbalanced-learn](https://imbalanced-learn.org/stable/) (SMOTE)
