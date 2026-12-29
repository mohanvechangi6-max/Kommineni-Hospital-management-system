export interface StockPhoto {
  src: string;
  srcSmall: string;
  alt: { en: string; te: string };
  credit: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

/** Free-licence stock photos, shown with an "Illustrative photo" label. They do not show this hospital. */
export const DEPARTMENT_PHOTOS: Record<string, StockPhoto> = {
  "cardiology": {
    "src": "/src/assets/images/departments/cardiology.webp",
    "srcSmall": "/src/assets/images/departments/cardiology-640.webp",
    "alt": {
      "en": "Doctor checking a patient’s blood pressure at a health camp in Howrah",
      "te": "Doctor checking a patient’s blood pressure at a health camp in Howrah"
    },
    "credit": "Biswarup Ganguly",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Blood_Pressure_Check_-_Howrah_-_2015-04-12_7599.JPG"
  },
  "neurology": {
    "src": "/src/assets/images/departments/neurology.webp",
    "srcSmall": "/src/assets/images/departments/neurology-640.webp",
    "alt": {
      "en": "Indian radiologist studying spine MRI images on two screens",
      "te": "Indian radiologist studying spine MRI images on two screens"
    },
    "credit": "Dr nilay singh shinde",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Dr_nilay_shinde_md_radiologist_working_on_mri.jpg"
  },
  "orthopaedics": {
    "src": "/src/assets/images/departments/orthopaedics.webp",
    "srcSmall": "/src/assets/images/departments/orthopaedics-640.webp",
    "alt": {
      "en": "X-ray image of a shoulder joint",
      "te": "X-ray image of a shoulder joint"
    },
    "credit": "Stefani Medina",
    "license": "Unsplash License",
    "licenseUrl": "https://unsplash.com/license",
    "sourceUrl": "https://unsplash.com/photos/x-ray-of-a-human-shoulder-and-upper-arm-cbdRcyFsCwI"
  },
  "general-medicine": {
    "src": "/src/assets/images/departments/general-medicine.webp",
    "srcSmall": "/src/assets/images/departments/general-medicine-640.webp",
    "alt": {
      "en": "Doctor checking a man’s blood pressure at a health camp in Howrah",
      "te": "Doctor checking a man’s blood pressure at a health camp in Howrah"
    },
    "credit": "Biswarup Ganguly",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Blood_Pressure_Check_-_Howrah_-_2015-04-12_7660.JPG"
  },
  "general-surgery": {
    "src": "/src/assets/images/departments/general-surgery.webp",
    "srcSmall": "/src/assets/images/departments/general-surgery-640.webp",
    "alt": {
      "en": "Surgeon under theatre lights in Bengaluru",
      "te": "Surgeon under theatre lights in Bengaluru"
    },
    "credit": "Mihira KL",
    "license": "Unsplash License",
    "licenseUrl": "https://unsplash.com/license",
    "sourceUrl": "https://unsplash.com/photos/a-surgeon-is-operating-on-a-patient-in-the-operating-room-91mg5YWxHvk"
  },
  "gastroenterology": {
    "src": "/src/assets/images/departments/gastroenterology.webp",
    "srcSmall": "/src/assets/images/departments/gastroenterology-640.webp",
    "alt": {
      "en": "Patient bed with monitor in a hospital in Nagpur",
      "te": "Patient bed with monitor in a hospital in Nagpur"
    },
    "credit": "Irshad Pathan",
    "license": "Unsplash License",
    "licenseUrl": "https://unsplash.com/license",
    "sourceUrl": "https://unsplash.com/photos/a-modern-hospital-room-with-an-adjustable-bed-3EIraOmufG4"
  },
  "urology": {
    "src": "/src/assets/images/departments/urology.webp",
    "srcSmall": "/src/assets/images/departments/urology-640.webp",
    "alt": {
      "en": "Operating theatre at a hospital in Ahmedabad",
      "te": "Operating theatre at a hospital in Ahmedabad"
    },
    "credit": "Dr.jayesh amin",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Laparoscopic_operating_theatre.jpg"
  },
  "gynaecology": {
    "src": "/src/assets/images/departments/gynaecology.webp",
    "srcSmall": "/src/assets/images/departments/gynaecology-640.webp",
    "alt": {
      "en": "Pregnancy ultrasound image on a scanner screen",
      "te": "Pregnancy ultrasound image on a scanner screen"
    },
    "credit": "Goleisureintl",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Obstetric_ultrasound_scan_monitor_showing_20-week_human_fetus_profile_in_Navi_Mumbai_2015.jpg"
  },
  "pulmonology": {
    "src": "/src/assets/images/departments/pulmonology.webp",
    "srcSmall": "/src/assets/images/departments/pulmonology-640.webp",
    "alt": {
      "en": "Breathing support machine with mask and tube",
      "te": "Breathing support machine with mask and tube"
    },
    "credit": "Ilasun",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Medical_instruments_012.jpg"
  },
  "ophthalmology": {
    "src": "/src/assets/images/departments/ophthalmology.webp",
    "srcSmall": "/src/assets/images/departments/ophthalmology-640.webp",
    "alt": {
      "en": "Eye testing machines at a clinic in Karimnagar",
      "te": "Eye testing machines at a clinic in Karimnagar"
    },
    "credit": "Syed Hussaini",
    "license": "Unsplash License",
    "licenseUrl": "https://unsplash.com/license",
    "sourceUrl": "https://unsplash.com/photos/eye-equipment-mDCuzdHh_bw"
  },
  "dentistry": {
    "src": "/src/assets/images/departments/dentistry.webp",
    "srcSmall": "/src/assets/images/departments/dentistry-640.webp",
    "alt": {
      "en": "Dentist in a mask treating a patient",
      "te": "Dentist in a mask treating a patient"
    },
    "credit": "Official U.S. Navy Page",
    "license": "Public domain",
    "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:A_Navy_dentist_exames_a_patient_at_sea.jpg"
  },
  "psychiatry": {
    "src": "/src/assets/images/departments/psychiatry.webp",
    "srcSmall": "/src/assets/images/departments/psychiatry-640.webp",
    "alt": {
      "en": "Calm counselling room with a sofa and chairs",
      "te": "Calm counselling room with a sofa and chairs"
    },
    "credit": "Faryal2000",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Insight_Therapy_Solutions.jpg"
  },
  "oncology": {
    "src": "/src/assets/images/departments/oncology.webp",
    "srcSmall": "/src/assets/images/departments/oncology-640.webp",
    "alt": {
      "en": "CyberKnife radiation therapy machine at a hospital in New Delhi",
      "te": "CyberKnife radiation therapy machine at a hospital in New Delhi"
    },
    "credit": "BLK Cyberkife Hospital, New Delhi, India",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Next_generation_CyberKnife_Machine_in_India.jpg"
  },
  "endocrinology": {
    "src": "/src/assets/images/departments/endocrinology.webp",
    "srcSmall": "/src/assets/images/departments/endocrinology-640.webp",
    "alt": {
      "en": "Finger-prick blood sugar test with a glucose meter",
      "te": "Finger-prick blood sugar test with a glucose meter"
    },
    "credit": "Biswarup Ganguly",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Blood_Glucose_Test_-_Health_Check-up_Camp_-_NCSM_-_Salt_Lake_City_-_Kolkata_2017-06-21_2887.JPG"
  },
  "plastic-surgery": {
    "src": "/src/assets/images/departments/plastic-surgery.webp",
    "srcSmall": "/src/assets/images/departments/plastic-surgery-640.webp",
    "alt": {
      "en": "Skull model used for planning facial surgery",
      "te": "Skull model used for planning facial surgery"
    },
    "credit": "Jan Witowski",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:3D_printed_facial_lesion.jpg"
  },
  "anaesthesiology": {
    "src": "/src/assets/images/departments/anaesthesiology.webp",
    "srcSmall": "/src/assets/images/departments/anaesthesiology-640.webp",
    "alt": {
      "en": "Technician checking an anaesthesia machine",
      "te": "Technician checking an anaesthesia machine"
    },
    "credit": "Governo do Estado de São Paulo",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Calibragem_de_novos_respiradores_no_Hospital_das_Cl%C3%ADnicas_(49923139941).jpg"
  },
  "emergency-medicine": {
    "src": "/src/assets/images/departments/emergency-medicine.webp",
    "srcSmall": "/src/assets/images/departments/emergency-medicine-640.webp",
    "alt": {
      "en": "Advanced life support ambulance at a hospital in Lucknow",
      "te": "Advanced life support ambulance at a hospital in Lucknow"
    },
    "credit": "Aman Chaturvedi",
    "license": "Unsplash License",
    "licenseUrl": "https://unsplash.com/license",
    "sourceUrl": "https://unsplash.com/photos/a-man-standing-next-to-an-ambulance-parked-on-the-side-of-a-road-U_elDBX-QAk"
  },
  "physiotherapy-rehabilitation": {
    "src": "/src/assets/images/departments/physiotherapy-rehabilitation.webp",
    "srcSmall": "/src/assets/images/departments/physiotherapy-rehabilitation-640.webp",
    "alt": {
      "en": "Therapist treating a man’s shoulder in Kolkata",
      "te": "Therapist treating a man’s shoulder in Kolkata"
    },
    "credit": "Goutam1962",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Physiotherapy_by_visually_challenged_at_kolkata,_march_2012.jpg"
  },
  "nephrology": {
    "src": "/src/assets/images/departments/nephrology.webp",
    "srcSmall": "/src/assets/images/departments/nephrology-640.webp",
    "alt": {
      "en": "Row of beds with monitors in a hospital ward in Assam",
      "te": "Row of beds with monitors in a hospital ward in Assam"
    },
    "credit": "AnjanBorah",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:A_hospital_ward_in_Assam_in_response_to_the_2020_COVID-19_pandemic.jpg"
  },
  "dermatology": {
    "src": "/src/assets/images/departments/dermatology.webp",
    "srcSmall": "/src/assets/images/departments/dermatology-640.webp",
    "alt": {
      "en": "Handheld scanner used to examine skin",
      "te": "Handheld scanner used to examine skin"
    },
    "credit": "Tf1 at English Wikipedia",
    "license": "Public domain",
    "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sia_scope.JPG"
  },
  "ent": {
    "src": "/src/assets/images/departments/ent.webp",
    "srcSmall": "/src/assets/images/departments/ent-640.webp",
    "alt": {
      "en": "Otoscope used for ear examinations",
      "te": "Otoscope used for ear examinations"
    },
    "credit": "Sarindam7",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Otoscope_or_Auriscope_ENT_Instrument_Medical.jpg"
  },
  "radiology": {
    "src": "/src/assets/images/departments/radiology.webp",
    "srcSmall": "/src/assets/images/departments/radiology-640.webp",
    "alt": {
      "en": "Technician and patient at an MRI scanner in a Jaipur hospital",
      "te": "Technician and patient at an MRI scanner in a Jaipur hospital"
    },
    "credit": "GeorgeWilliams21",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:MRI_Scanner_at_Narayana_Multispeciality_Hospital,_Jaipur.jpg"
  },
  "vascular-surgery": {
    "src": "/src/assets/images/departments/vascular-surgery.webp",
    "srcSmall": "/src/assets/images/departments/vascular-surgery-640.webp",
    "alt": {
      "en": "Vascular imaging room with a C-arm X-ray machine",
      "te": "Vascular imaging room with a C-arm X-ray machine"
    },
    "credit": "Navy Medicine",
    "license": "Public domain",
    "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Interventional_radiology_A.jpg"
  },
  "rheumatology": {
    "src": "/src/assets/images/departments/rheumatology.webp",
    "srcSmall": "/src/assets/images/departments/rheumatology-640.webp",
    "alt": {
      "en": "Hands with arthritis in the finger joints",
      "te": "Hands with arthritis in the finger joints"
    },
    "credit": "Ian Furst",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Arthritic_hands_in_pain.jpg"
  },
  "pain-management": {
    "src": "/src/assets/images/departments/pain-management.webp",
    "srcSmall": "/src/assets/images/departments/pain-management-640.webp",
    "alt": {
      "en": "Nerve stimulation device with electrode pads",
      "te": "Nerve stimulation device with electrode pads"
    },
    "credit": "Yeza",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Tens.jpg"
  },
  "paediatrics": {
    "src": "/src/assets/images/departments/paediatrics.webp",
    "srcSmall": "/src/assets/images/departments/paediatrics-640.webp",
    "alt": {
      "en": "Newborn care ward with a baby cot",
      "te": "Newborn care ward with a baby cot"
    },
    "credit": "U.S. Navy photo by Mass Communication Specialist 3rd Class Jake Berenguer",
    "license": "Public domain",
    "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:US_Navy_090814-N-6326B-001_A_mock_set-up_of_the_new_pod_design_in_the_Neonatal_Intensive_Care_Unit_(NICU)_at_Naval_Medical_Center_San_Diego_(NMCSD)_is_on_display_during_an_open_house.jpg"
  },
  "critical-care-medicine": {
    "src": "/src/assets/images/departments/critical-care-medicine.webp",
    "srcSmall": "/src/assets/images/departments/critical-care-medicine-640.webp",
    "alt": {
      "en": "Beds with bedside monitors in a hospital in Nagpur",
      "te": "Beds with bedside monitors in a hospital in Nagpur"
    },
    "credit": "Irshad Pathan",
    "license": "Unsplash License",
    "licenseUrl": "https://unsplash.com/license",
    "sourceUrl": "https://unsplash.com/photos/hospital-room-with-three-beds-and-medical-equipment-cTH0dAHdqtQ"
  }
};
