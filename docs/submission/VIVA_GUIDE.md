# DOPPLR viva guide

## Practical questions and answers

**Q: What problem does DOPPLR solve?**

A: It classifies a saved acoustic spectrogram image into one of seven numeric gesture folders. It does not claim live audio, webcam or physical velocity measurement.

**Q: What data was used?**

A: The pinned ISAC-Gesture revision contains 1,820 real PNG images in the audited subset, 260 per class. The original 50x values in the notebook were only projection values and were not used as real data.

**Q: How were data splits made?**

A: Participant and repetition fields are grouped together. Seed 335 produces training, validation and test partitions. The test set has 364 images and all seven classes.

**Q: What preprocessing is applied?**

A: RGB is resized bilinearly to 112×112 and scaled to 0–1. Contrast is R−B and brightness is luminance. A 3×3 mean, row median, outer 20-row column median and scale factor 4 are applied.

**Q: Which model was selected?**

A: The Custom CNN was selected using validation macro F1 and exported as custom_cnn-1.0.

**Q: What measured metrics are real?**

A: Held-out accuracy was 96.428571%, macro precision 96.753187%, macro recall 96.428571%, macro F1 96.428624%, and macro one-vs-rest ROC-AUC 99.902261%. The model predicted 351 of 364 test images correctly.

**Q: What is the limitation?**

A: The test set comes from known participants and repetitions. It does not establish performance for new people or devices.

**Q: How is identity secured?**

A: Passwords use Argon2id. Login uses OAuth2 form fields and returns a signed 20-minute JWT. Protected routes verify the account and role.

**Q: How is ownership enforced?**

A: Prediction and analysis queries include the current owner ObjectId. Cross-user updates and reads are rejected.

**Q: How does the frontend get metrics?**

A: `/metrics` is protected and reads a matching stored evaluation by model version and artifact digest.

**Q: How is the model loaded?**

A: FastAPI verifies checksum, class order, preprocessing version, shape and finite seven-score output once at startup and again on reload.

**Q: Who should explain what?**

- Muhammad Usman: dataset gathering, cleaning and preprocessing.
- Azka Ateeq Abbasi: frontend, accessibility and walkthrough.
- M. Zain ul Abidien: FastAPI, MongoDB, security and model integration.

## Viva safety

Do not claim:

- 96.60% or 97.96% as current measured results.
- Instructor approval.
- Real-time acoustic or unseen-person accuracy.
- A live-audio system.

Use the exact model name `custom_cnn-1.0` and 351 correct predictions out of 364.
