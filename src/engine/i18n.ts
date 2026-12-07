export type AppLanguage = 'EN' | 'ES' | 'ZH';

export type TimelineBucketId = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'BEDTIME';

export interface TimelineBucketContent {
  id: TimelineBucketId;
  emoji: string;
  label: string;
  timeLabel: string;
  statusBadge: string;
  scheduledMinutes: number;
  medId: string;
  medicationName: string;
  dose: string;
  badges: string[];
  whyTakeIt: string;
  skipRiskLevel: 'CRITICAL' | 'MODERATE' | 'LOW';
  skipRiskHeadline: string;
  skipRiskExplanation: string;
  ctaLabel: string;
  isDueNow: boolean;
}

export interface LocalizedStrings {
  greeting: (firstName: string) => string;
  privacyShieldOnline: string;
  privacyShieldOffline: string;
  offlineBannerText: string;
  nav: {
    home: string;
    dispense: string;
    schedule: string;
    prn: string;
    inventory: string;
    setup: string;
    refillHatch: string;
  };
  dosing: {
    subtitle: string;
    medsInCupHeading: (timeLabel: string) => string;
    whyTakeHeading: (medName: string) => string;
    skipRiskHeading: string;
    skipRiskLevelLabels: {
      CRITICAL: string;
      MODERATE: string;
      LOW: string;
    };
    prnQuickCardTitle: string;
    prnQuickCardCountdown: string;
    prnQuickCardHint: string;
    todaysCupsTitle: string;
    dispensingNow: string;
    liftCup: string;
    confirmTaken: string;
    allTakenStatus: string;
  };
  timelineBuckets: Record<TimelineBucketId, TimelineBucketContent>;
  inventory: {
    headerTitle: string;
    manualEntryToggle: string;
    myChartSyncedToggle: string;
    liveSyncBadge: string;
    triageListTitle: string;
    clinicalRecordPrefix: string;
    clinicianModuleTitle: string;
    safetyModuleTitle: string;
    fulfillmentModuleTitle: string;
    foodRequirementLabel: string;
    interactionsLabel: string;
    refillDispatchCta: string;
    refillDispatchToast: string;
    messageDoctorCta: string;
    tabs: {
      triage: string;
      caregiver: string;
      history: string;
      manualSetup: string;
    };
  };
  careCoach: {
    subtitle: string;
    title: string;
    closeLabel: string;
    ibuprofenLastDispensed: string;
    ibuprofenReason: string;
    ibuprofenCountdown: string;
    alternativesHeader: string;
    heatingPadTitle: string;
    heatingPadButton: string;
    hydrationTitle: string;
    hydrationBody: string;
    caregiverTitle: string;
    caregiverButton: string;
    escalationNotice: string;
    callClinicButton: string;
  };
}

export const LOCALIZATION_DICTIONARY: Record<AppLanguage, LocalizedStrings> = {
  EN: {
    greeting: (firstName) => `Good Morning, ${firstName}`,
    privacyShieldOnline: 'Local Edge Mode · 100% On-Device Privacy',
    privacyShieldOffline: '⚡ Offline Edge Mode (48h Battery Backup Active)',
    offlineBannerText:
      'Network disconnected: Dosing schedules remain 100% functional via local database. Zero medication lockout.',
    nav: {
      home: 'Home',
      dispense: 'Dispense',
      schedule: 'Schedule',
      prn: 'As-Needed',
      inventory: 'Inventory & EHR',
      setup: 'Patient Setup',
      refillHatch: 'Refill Hatch',
    },
    dosing: {
      subtitle: 'Grouped medications dispense together into one cup',
      medsInCupHeading: (timeLabel) => `Medications in Your ${timeLabel} Cup (Tap any card for details)`,
      whyTakeHeading: (medName) => `Why Take ${medName}`,
      skipRiskHeading: 'Skip-Risk Assessment',
      skipRiskLevelLabels: {
        CRITICAL: 'CRITICAL',
        MODERATE: 'MODERATE',
        LOW: 'LOW',
      },
      prnQuickCardTitle: 'As-Needed Relief (PRN): Ibuprofen 200mg',
      prnQuickCardCountdown: '⏱ Next safe dose in: 2h 15m',
      prnQuickCardHint: 'Tap for Care Coach guidance',
      todaysCupsTitle: "Today's Cups",
      dispensingNow: 'Dispensing 8:00 AM Medication Cup...',
      liftCup: 'Lift 8:00 AM Medication Cup from Tray',
      confirmTaken: 'Hey, I took those',
      allTakenStatus: 'Completed for this time period',
    },
    timelineBuckets: {
      MORNING: {
        id: 'MORNING',
        emoji: '🌅',
        label: 'Morning · 8:00 AM',
        timeLabel: '8:00 AM',
        statusBadge: 'Due Now',
        scheduledMinutes: 480,
        medId: 'lisinopril-10',
        medicationName: 'Lisinopril',
        dose: '10mg',
        badges: ['Take with Food', 'Time Sensitive', 'Heart & BP'],
        whyTakeIt: 'Keeps blood pressure steady and protects kidneys from chronic strain.',
        skipRiskLevel: 'CRITICAL',
        skipRiskHeadline: 'CRITICAL',
        skipRiskExplanation: 'High Risk: Skipping risks dangerous blood pressure spikes.',
        ctaLabel: 'DISPENSE 8:00 AM MEDICATION CUP',
        isDueNow: true,
      },
      AFTERNOON: {
        id: 'AFTERNOON',
        emoji: '☀️',
        label: 'Afternoon · 1:00 PM',
        timeLabel: '1:00 PM',
        statusBadge: 'Upcoming',
        scheduledMinutes: 720,
        medId: 'metformin-500',
        medicationName: 'Metformin',
        dose: '500mg',
        badges: ['Take with Meal', 'Blood Sugar / Diabetes'],
        whyTakeIt:
          'Helps your body absorb lunch carbohydrates and maintains steady blood glucose.',
        skipRiskLevel: 'MODERATE',
        skipRiskHeadline: 'MODERATE',
        skipRiskExplanation:
          'Moderate Risk: Blood sugar will elevate; safe window before 3:00 PM.',
        ctaLabel: 'SCHEDULED FOR 1:00 PM (LOCKED UNTIL 12:45 PM)',
        isDueNow: false,
      },
      EVENING: {
        id: 'EVENING',
        emoji: '🌙',
        label: 'Evening · 6:30 PM',
        timeLabel: '6:30 PM',
        statusBadge: 'Upcoming',
        scheduledMinutes: 1200,
        medId: 'atorvastatin-20',
        medicationName: 'Atorvastatin',
        dose: '20mg',
        badges: ['With or Without Food', 'Cholesterol'],
        whyTakeIt: 'Prevents arterial plaque buildup and protects cardiac vessels overnight.',
        skipRiskLevel: 'LOW',
        skipRiskHeadline: 'LOW',
        skipRiskExplanation: 'Safe to take within 2 hours of dinner.',
        ctaLabel: 'SCHEDULED FOR 6:30 PM',
        isDueNow: false,
      },
      BEDTIME: {
        id: 'BEDTIME',
        emoji: '🛌',
        label: 'Bedtime · 9:30 PM',
        timeLabel: '9:30 PM',
        statusBadge: 'Upcoming',
        scheduledMinutes: 1290,
        medId: 'melatonin-magnesium-bedtime',
        medicationName: 'Melatonin 3mg & Magnesium',
        dose: '3mg / 200mg',
        badges: ['Take 30m Before Sleep', 'Rest & Muscle Recovery'],
        whyTakeIt: 'Supports natural sleep cycles and prevents nighttime muscle cramps.',
        skipRiskLevel: 'LOW',
        skipRiskHeadline: 'LOW',
        skipRiskExplanation: 'Optional nutritional support.',
        ctaLabel: 'SCHEDULED FOR 9:30 PM',
        isDueNow: false,
      },
    },
    inventory: {
      headerTitle: 'Prescription Inventory & Clinical Health Records',
      manualEntryToggle: 'Manual Schedule Entry',
      myChartSyncedToggle: 'Synced with Epic MyChart EHR',
      liveSyncBadge: '● Live SMART on FHIR Sync',
      triageListTitle: 'Medication Triage List',
      clinicalRecordPrefix: 'Clinical Record:',
      clinicianModuleTitle: 'Prescribing Clinician & Verification',
      safetyModuleTitle: 'Safety & Administration Rules',
      fulfillmentModuleTitle: 'Direct Action Fulfillment Bar',
      foodRequirementLabel: 'Food Requirement',
      interactionsLabel: 'Drug Interaction Warnings',
      refillDispatchCta: '⚡ 1-Tap Refill Dispatch (Walgreens #4012)',
      refillDispatchToast:
        'Refill order #8841 sent to Walgreens Pharmacy. Expected delivery: Tomorrow by 2:00 PM.',
      messageDoctorCta: 'Message Dr. Vance for Renewal',
      tabs: {
        triage: 'Triage Inspector',
        caregiver: 'Caregiver Alerts',
        history: 'Medication History',
        manualSetup: 'Manual Setup',
      },
    },
    careCoach: {
      subtitle: 'Safe Dosing Interval Guard Active',
      title: 'Care Coach: Medication Timing & Safety',
      closeLabel: 'Close',
      ibuprofenLastDispensed: 'Ibuprofen 200mg was last dispensed today at 7:30 AM.',
      ibuprofenReason:
        'To protect your stomach lining and kidneys, this medication requires a mandatory 4-hour resting window between doses.',
      ibuprofenCountdown: '⏱ Next safe dose available in: 2 hours 15 minutes (at 11:30 AM)',
      alternativesHeader: 'In the meantime, would you like to try:',
      heatingPadTitle: '🔥 Warm Heating Pad',
      heatingPadButton: 'Set a 15-Min Comfort Timer',
      hydrationTitle: '💧 Hydration Check',
      hydrationBody: 'Drinking a warm glass of water can help with joint tension.',
      caregiverTitle: '📞 Check In With Caregiver',
      caregiverButton: 'Send Quick Pain Update to Sarah',
      escalationNotice:
        'If your pain is severe or sudden, do not wait for the timer. Tap below to notify your care team.',
      callClinicButton: "Call Dr. Vance's Clinic",
    },
  },
  ES: {
    greeting: (firstName) => `Buenos Días, ${firstName}`,
    privacyShieldOnline: 'Modo Local Seguro · 100% Privacidad en el Dispositivo',
    privacyShieldOffline: '⚡ Offline Edge Mode (48h Battery Backup Active)',
    offlineBannerText:
      'Red desconectada: Los horarios de medicación siguen 100% activos mediante la base de datos local. Cero bloqueo.',
    nav: {
      home: 'Inicio',
      dispense: 'Dispensar',
      schedule: 'Horario',
      prn: 'Según Necesidad',
      inventory: 'Inventario y EHR',
      setup: 'Configuración',
      refillHatch: 'Recargar',
    },
    dosing: {
      subtitle: 'Los medicamentos del mismo horario se dispensan juntos en un solo vaso',
      medsInCupHeading: (timeLabel) => `Medicamentos en su vaso de las ${timeLabel}`,
      whyTakeHeading: (medName) => `Por qué tomar ${medName}`,
      skipRiskHeading: 'Evaluación de Riesgo por Omisión',
      skipRiskLevelLabels: {
        CRITICAL: 'CRÍTICO',
        MODERATE: 'MODERADO',
        LOW: 'BAJO',
      },
      prnQuickCardTitle: 'Alivio Según Necesidad: Ibuprofeno 200mg',
      prnQuickCardCountdown: '⏱ Próxima dosis segura en: 2h 15m',
      prnQuickCardHint: 'Toque para guía de Care Coach',
      todaysCupsTitle: 'Vasos de Hoy',
      dispensingNow: 'Dispensando vaso de medicación 8:00 AM...',
      liftCup: 'Retirar vaso de medicación de la bandeja',
      confirmTaken: 'Listo, ya los tomé',
      allTakenStatus: 'Completado para este horario',
    },
    timelineBuckets: {
      MORNING: {
        id: 'MORNING',
        emoji: '🌅',
        label: 'Mañana · 8:00 AM',
        timeLabel: '8:00 AM',
        statusBadge: 'Ahora',
        scheduledMinutes: 480,
        medId: 'lisinopril-10',
        medicationName: 'Lisinopril',
        dose: '10mg',
        badges: ['Tomar con Comida', 'Hora Crítica', 'Corazón y Presión'],
        whyTakeIt:
          'Mantiene la presión arterial estable y protege los riñones del desgaste crónico.',
        skipRiskLevel: 'CRITICAL',
        skipRiskHeadline: 'CRÍTICO',
        skipRiskExplanation:
          'Riesgo Alto: Omitir esta dosis puede causar picos peligrosos de presión.',
        ctaLabel: 'DISPENSAR VASO DE MEDICACIÓN 8:00 AM',
        isDueNow: true,
      },
      AFTERNOON: {
        id: 'AFTERNOON',
        emoji: '☀️',
        label: 'Tarde · 1:00 PM',
        timeLabel: '1:00 PM',
        statusBadge: 'Próximo',
        scheduledMinutes: 720,
        medId: 'metformin-500',
        medicationName: 'Metformina',
        dose: '500mg',
        badges: ['Tomar con Comida', 'Azúcar en Sangre / Diabetes'],
        whyTakeIt:
          'Ayuda a su cuerpo a absorber los carbohidratos del almuerzo y mantiene estable la glucosa.',
        skipRiskLevel: 'MODERATE',
        skipRiskHeadline: 'MODERADO',
        skipRiskExplanation:
          'Riesgo Moderado: La glucosa aumentará; ventana segura antes de las 3:00 PM.',
        ctaLabel: 'PROGRAMADO PARA 1:00 PM (BLOQUEADO HASTA 12:45 PM)',
        isDueNow: false,
      },
      EVENING: {
        id: 'EVENING',
        emoji: '🌙',
        label: 'Noche · 6:30 PM',
        timeLabel: '6:30 PM',
        statusBadge: 'Próximo',
        scheduledMinutes: 1200,
        medId: 'atorvastatin-20',
        medicationName: 'Atorvastatina',
        dose: '20mg',
        badges: ['Con o Sin Comida', 'Colesterol'],
        whyTakeIt:
          'Previene la acumulación de placa arterial y protege los vasos cardíacos durante la noche.',
        skipRiskLevel: 'LOW',
        skipRiskHeadline: 'BAJO',
        skipRiskExplanation: 'Seguro de tomar dentro de las 2 horas posteriores a la cena.',
        ctaLabel: 'PROGRAMADO PARA 6:30 PM',
        isDueNow: false,
      },
      BEDTIME: {
        id: 'BEDTIME',
        emoji: '🛌',
        label: 'Al Acostarse · 9:30 PM',
        timeLabel: '9:30 PM',
        statusBadge: 'Próximo',
        scheduledMinutes: 1290,
        medId: 'melatonin-magnesium-bedtime',
        medicationName: 'Melatonina 3mg y Magnesio',
        dose: '3mg / 200mg',
        badges: ['30 min Antes de Dormir', 'Descanso y Recuperación Muscular'],
        whyTakeIt:
          'Apoya los ciclos naturales de sueño y previene los calambres musculares nocturnos.',
        skipRiskLevel: 'LOW',
        skipRiskHeadline: 'BAJO',
        skipRiskExplanation: 'Apoyo nutricional opcional.',
        ctaLabel: 'PROGRAMADO PARA 9:30 PM',
        isDueNow: false,
      },
    },
    inventory: {
      headerTitle: 'Inventario de Recetas e Historial Clínico',
      manualEntryToggle: 'Ingreso Manual de Horario',
      myChartSyncedToggle: 'Sincronizado con Epic MyChart EHR',
      liveSyncBadge: '● Sincronización SMART on FHIR',
      triageListTitle: 'Lista de Prioridad de Medicamentos',
      clinicalRecordPrefix: 'Registro Clínico:',
      clinicianModuleTitle: 'Médico Prescriptor y Verificación',
      safetyModuleTitle: 'Reglas de Seguridad y Administración',
      fulfillmentModuleTitle: 'Acciones Directas de Surtido',
      foodRequirementLabel: 'Requisito Alimentario',
      interactionsLabel: 'Advertencias de Interacción',
      refillDispatchCta: '⚡ Solicitar Resurtido en 1 Toque (Walgreens #4012)',
      refillDispatchToast:
        'Pedido #8841 enviado a Walgreens Pharmacy. Entrega estimada: Mañana a las 2:00 PM.',
      messageDoctorCta: 'Enviar Mensaje a Dra. Vance para Renovación',
      tabs: {
        triage: 'Inspector Clínico',
        caregiver: 'Alertas Cuidador',
        history: 'Historial',
        manualSetup: 'Ajuste Manual',
      },
    },
    careCoach: {
      subtitle: 'Protección de Intervalo Seguro Activa',
      title: 'Care Coach: Horario y Seguridad del Medicamento',
      closeLabel: 'Cerrar',
      ibuprofenLastDispensed: 'Ibuprofeno 200mg se dispensó hoy por última vez a las 7:30 AM.',
      ibuprofenReason:
        'Para proteger el estómago y los riñones, este medicamento requiere una pausa obligatoria de 4 horas entre dosis.',
      ibuprofenCountdown: '⏱ Próxima dosis segura disponible en: 2 horas 15 minutos (a las 11:30 AM)',
      alternativesHeader: 'Mientras tanto, ¿le gustaría probar:',
      heatingPadTitle: '🔥 Compresa Tibia',
      heatingPadButton: 'Temporizador de Confort de 15 Min',
      hydrationTitle: '💧 Hidratación',
      hydrationBody: 'Beber un vaso de agua tibia puede aliviar la tensión articular.',
      caregiverTitle: '📞 Avisar al Cuidador',
      caregiverButton: 'Enviar Aviso de Dolor a Sarah',
      escalationNotice:
        'Si su dolor es intenso o repentino, no espere al temporizador. Toque abajo para avisar a su equipo médico.',
      callClinicButton: 'Llamar a la Clínica de Dra. Vance',
    },
  },
  ZH: {
    greeting: (firstName) => `早上好，${firstName}`,
    privacyShieldOnline: '本地邊緣模式 · 100% 本地隱私保障',
    privacyShieldOffline: '⚡ Offline Edge Mode (48h Battery Backup Active)',
    offlineBannerText:
      '網路已斷開：本地資料庫持續運作，服藥排程 100% 正常執行，零停藥鎖定。',
    nav: {
      home: '首頁',
      dispense: '出藥',
      schedule: '排程',
      prn: '按需用藥',
      inventory: '庫存與病歷',
      setup: '病患設定',
      refillHatch: '補充艙',
    },
    dosing: {
      subtitle: '同一時段藥物將合併出藥至同一個藥杯',
      medsInCupHeading: (timeLabel) => `${timeLabel} 藥杯內含藥物（點選卡片檢視詳情）`,
      whyTakeHeading: (medName) => `為何服用 ${medName}`,
      skipRiskHeading: '漏服風險評估',
      skipRiskLevelLabels: {
        CRITICAL: '高風險',
        MODERATE: '中風險',
        LOW: '低風險',
      },
      prnQuickCardTitle: '按需止痛 (PRN)：布洛芬 200mg',
      prnQuickCardCountdown: '⏱ 下次安全服藥時間還剩：2小時15分',
      prnQuickCardHint: '點選開啟 Care Coach 安全指導',
      todaysCupsTitle: '今日藥杯',
      dispensingNow: '正在出藥 8:00 AM 藥杯...',
      liftCup: '從托盤取出 8:00 AM 藥杯',
      confirmTaken: '我已服藥完成',
      allTakenStatus: '此時段已完成服藥',
    },
    timelineBuckets: {
      MORNING: {
        id: 'MORNING',
        emoji: '🌅',
        label: '早晨 · 8:00 AM',
        timeLabel: '8:00 AM',
        statusBadge: '應服藥',
        scheduledMinutes: 480,
        medId: 'lisinopril-10',
        medicationName: 'Lisinopril',
        dose: '10mg',
        badges: ['隨餐服用', '時間敏感', '心臟與血壓'],
        whyTakeIt: '保持血壓平穩，保護腎臟免受長期負荷。',
        skipRiskLevel: 'CRITICAL',
        skipRiskHeadline: '高風險',
        skipRiskExplanation: '高風險：漏服可能導致血壓危險性升高。',
        ctaLabel: '出藥 8:00 AM 藥杯',
        isDueNow: true,
      },
      AFTERNOON: {
        id: 'AFTERNOON',
        emoji: '☀️',
        label: '下午 · 1:00 PM',
        timeLabel: '1:00 PM',
        statusBadge: '稍後',
        scheduledMinutes: 720,
        medId: 'metformin-500',
        medicationName: 'Metformin',
        dose: '500mg',
        badges: ['隨餐服用', '血糖 / 糖尿病'],
        whyTakeIt: '協助身體吸收午餐碳水化合物並維持血糖穩定。',
        skipRiskLevel: 'MODERATE',
        skipRiskHeadline: '中風險',
        skipRiskExplanation: '中風險：血糖可能上升；請於下午 3:00 前服用。',
        ctaLabel: '排定於 1:00 PM（12:45 PM 解鎖）',
        isDueNow: false,
      },
      EVENING: {
        id: 'EVENING',
        emoji: '🌙',
        label: '傍晚 · 6:30 PM',
        timeLabel: '6:30 PM',
        statusBadge: '稍後',
        scheduledMinutes: 1200,
        medId: 'atorvastatin-20',
        medicationName: 'Atorvastatin',
        dose: '20mg',
        badges: ['空腹或隨餐皆可', '膽固醇'],
        whyTakeIt: '預防動脈斑塊堆積，夜間保護心臟血管健康。',
        skipRiskLevel: 'LOW',
        skipRiskHeadline: '低風險',
        skipRiskExplanation: '晚餐後 2 小時內服用皆安全。',
        ctaLabel: '排定於 6:30 PM',
        isDueNow: false,
      },
      BEDTIME: {
        id: 'BEDTIME',
        emoji: '🛌',
        label: '睡前 · 9:30 PM',
        timeLabel: '9:30 PM',
        statusBadge: '稍後',
        scheduledMinutes: 1290,
        medId: 'melatonin-magnesium-bedtime',
        medicationName: '褪黑激素 3mg 與鎂',
        dose: '3mg / 200mg',
        badges: ['睡前30分鐘服用', '助眠與肌肉放鬆'],
        whyTakeIt: '支持自然睡眠週期並預防夜間肌肉抽筋。',
        skipRiskLevel: 'LOW',
        skipRiskHeadline: '低風險',
        skipRiskExplanation: '選擇性營養輔助補充品。',
        ctaLabel: '排定於 9:30 PM',
        isDueNow: false,
      },
    },
    inventory: {
      headerTitle: '處方庫存與臨床健康紀錄',
      manualEntryToggle: '手動排程輸入',
      myChartSyncedToggle: '已同步 Epic MyChart EHR',
      liveSyncBadge: '● 即時 SMART on FHIR 同步',
      triageListTitle: '藥物庫存分級清單',
      clinicalRecordPrefix: '臨床病歷：',
      clinicianModuleTitle: '開立醫師與驗證資訊',
      safetyModuleTitle: '用藥安全與服藥規範',
      fulfillmentModuleTitle: '快速續藥與醫療聯繫',
      foodRequirementLabel: '飲食需求',
      interactionsLabel: '藥物交互作用提醒',
      refillDispatchCta: '⚡ 一鍵發送續藥（Walgreens #4012）',
      refillDispatchToast: '續藥訂單 #8841 已送出至 Walgreens 藥局。預計明日下午 2:00 前送達。',
      messageDoctorCta: '聯繫 Dr. Vance 申請續處方',
      tabs: {
        triage: '臨床分級檢視',
        caregiver: '照護通知',
        history: '用藥紀錄',
        manualSetup: '手動設定',
      },
    },
    careCoach: {
      subtitle: '安全用藥間隔防護已啟動',
      title: 'Care Coach：用藥時間與安全指導',
      closeLabel: '關閉',
      ibuprofenLastDispensed: '布洛芬 200mg 今日上次出藥時間為上午 7:30。',
      ibuprofenReason: '為保護胃黏膜與腎臟健康，此藥物兩次服用間必須間隔至少 4 小時。',
      ibuprofenCountdown: '⏱ 下次安全服藥時間還剩：2小時15分（上午 11:30）',
      alternativesHeader: '等待期間，建議您可以先嘗試：',
      heatingPadTitle: '🔥 溫熱敷墊',
      heatingPadButton: '設定 15 分鐘舒緩計時',
      hydrationTitle: '💧 溫水補充',
      hydrationBody: '喝一杯溫水有助於舒緩關節緊繃不適。',
      caregiverTitle: '📞 聯繫照護者',
      caregiverButton: '傳送疼痛近況給 Sarah',
      escalationNotice: '若疼痛劇烈或突然加劇，請勿等待計時結束，立即點選下方通知醫療團隊。',
      callClinicButton: '致電 Dr. Vance 診所',
    },
  },
};

export function getLocalizedCopy(language: AppLanguage): LocalizedStrings {
  return LOCALIZATION_DICTIONARY[language];
}
