-- Members may create only a pending request for an active paid plan.
-- Activation and payment confirmation remain administrative operations.
REVOKE INSERT ON public.memberships FROM authenticated;
GRANT INSERT (user_id, plan_id, status) ON public.memberships TO authenticated;

CREATE UNIQUE INDEX memberships_one_pending_per_user_idx
  ON public.memberships (user_id) WHERE status = 'pending';

CREATE POLICY memberships_request_own_paid_plan ON public.memberships
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.membership_plans AS plan
      WHERE plan.id = plan_id AND plan.is_active AND plan.price_vnd > 0
    )
  );
