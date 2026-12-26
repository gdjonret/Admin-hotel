// Last check before an arrival or a departure records money, or records none.
import React from 'react';
import { Lines, QuestionWindow } from '../../../../components/forms/FormWindow';
import { formatFCFA, formatPaymentMethod } from '../../../../lib/formatters';

/** What is paid now, and the state of the bill afterwards. payment: { type, amount, method } */
export const settle = (payment, { total, paid }) => {
  const balance = Math.max(0, total - paid);
  const now = balance === 0 || payment.type === 'none' ? 0 : payment.type === 'full' ? balance : Number(payment.amount) || 0;
  const amountPaid = paid + now;
  return {
    balance,
    now,
    left: balance - now,
    amountPaid,
    paymentStatus: amountPaid >= total ? 'PAID' : amountPaid > 0 ? 'PARTIAL' : 'PENDING',
    problem: payment.type !== 'partial' || balance === 0 ? ''
      : now <= 0 ? 'Entrez un montant supérieur à zéro'
        : now > balance ? `Le montant dépasse le reste à payer (${formatFCFA(balance)})` : ''
  };
};

export default function PaymentQuestion({ guestName, method, now, left, onConfirm, onCancel }) {
  return (
    <QuestionWindow
      title={now > 0 ? 'Confirmer le paiement ?' : 'Continuer sans paiement ?'}
      subtitle={guestName}
      confirmText={now > 0 ? 'Confirmer' : 'Continuer sans paiement'}
      cancelText="Retour"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {now > 0
        ? <Lines rows={[['Montant reçu', formatFCFA(now)], ['Mode de paiement', formatPaymentMethod(method)], ['Reste après paiement', formatFCFA(left)]]} />
        : <p>Le client devra encore payer {formatFCFA(left)}.</p>}
    </QuestionWindow>
  );
}
