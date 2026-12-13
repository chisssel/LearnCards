// Этот блок временно исключён из каталога тренировки.
export const kubernetesCards = [
  {
    id: 'k8s-deployment-service', topic: 'kubernetes',
    question: 'Для чего нужны Deployment и Service?',
    answer: 'Deployment управляет репликами Pod и обновлением приложения. Service даёт устойчивую точку доступа к набору Pod, обычно выбранному по меткам.',
    practical: 'Если у Service нет адресов назначения, сравни его selector с метками Pod и проверь состояние EndpointSlice.',
  },
  {
    id: 'k8s-probes', topic: 'kubernetes',
    question: 'Чем readinessProbe отличается от livenessProbe?',
    answer: 'Readiness определяет готовность контейнера принимать трафик. Повторные провалы liveness заставляют kubelet перезапустить контейнер.',
    practical: 'Для долгого запуска используй startupProbe. Пока она не успешна, liveness и readiness не выполняются.',
  },
];
