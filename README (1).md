# Dataset

`used_cars.csv`: 6,019 used-car listings from India (model years 1998 to 2019, 11 cities).

- **Copied from:** `Data_Train.csv` in <https://github.com/gothamv/estimotor>, on 24 December 2026.
- **Original publisher:** the data is commonly attributed to "Used Cars Price Prediction" by Avi Kasliwal on Kaggle (<https://www.kaggle.com/avikasliwal/used-cars-price-prediction>). This copy was not compared file-for-file with the Kaggle one.
- **Licence:** not confirmed. It is included for academic, non-commercial coursework only and will be removed on a rights holder's request.
- **Prices** are in INR lakh (1 lakh = 100,000) and reflect the period the data was collected. They are **not current market prices**.

| Column used | Meaning |
|---|---|
| Name | Split into brand and model |
| Location | City of the listing |
| Year | Manufacturing year |
| Kilometers_Driven | Odometer reading |
| Fuel_Type | Petrol, Diesel, CNG, LPG, Electric |
| Transmission | Manual or Automatic |
| Owner_Type | First, Second, Third, Fourth & Above |
| Price | Target, in INR lakh |

`Mileage`, `Engine`, `Power` and `Seats` are not used, because the app does not ask the user for them.

**Cleaning** (`src/data.py`): rows above 500,000 km are removed as likely entry errors, brand and model spellings are normalised, and 6,015 rows remain.
