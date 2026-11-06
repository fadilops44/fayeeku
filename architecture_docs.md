
# FAYEEKU - Documentation Technique

## 1. Workflow de Paiement Planifié
1. **Initialisation** : Le Marchand crée un `Subscription`. Le système génère un `paymentToken` et calcule le `nextBillingAt`.
2. **Lien Unique** : Un lien `fayekou.sn/pay/[token]` est envoyé au client.
3. **Validation Client** : Le client choisit son mode (Wave/OM). 
4. **Exécution** : 
   - Pour le premier paiement : Paiement immédiat.
   - Pour les suivants : BullMQ déclenche une tentative à `nextBillingAt`.
5. **Idempotence** : Chaque transaction génère une `idempotencyKey` basée sur `subscriptionId` + `billingDate`.

## 2. Automatisations (BullMQ / Redis)
- **Job `check-reminders`** : Tourne toutes les heures.
  - Si `now` = `nextBillingAt - 2 days` -> Notifier J-2.
  - Si `now` = `nextBillingAt - 1 day` -> Notifier J-1.
- **Job `process-recurring`** : Tourne à minuit.
  - Identifie les `Subscription` où `nextBillingAt` <= `now`.
  - Crée une `Transaction` PENDING.
  - Tente le débit via l'API Provider.

## 3. Stratégie de Suspension
- Si une transaction échoue, le système tente 3 retries (H+6, J+1, J+2).
- Après 3 échecs consécutifs, le statut du `Subscription` passe à `SUSPENDED`.
- Notification immédiate au Marchand et au Client.

## 4. Sécurité Fintech
- **Signatures Webhook** : Validation systématique du header HMAC.
- **Data Privacy** : Aucun numéro de carte ou secret provider n'est stocké en clair (tout est géré par les tokens providers).
- **Audit Trail** : Chaque action (création, modification, échec paiement) est loggée dans `AuditLog`.
