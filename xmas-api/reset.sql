-- Wipes winners, rate-limit rows and the chosen release moment.
DELETE FROM winners;
DELETE FROM attempts;
DELETE FROM meta;
