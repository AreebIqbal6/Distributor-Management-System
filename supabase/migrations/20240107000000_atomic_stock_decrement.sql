-- ==============================================================================
-- ATOMIC INVENTORY DEDUCTION & HIGH-CONCURRENCY RPC PROCEDURES (10,000+ USERS)
-- ==============================================================================

-- 1. Atomic Product Stock Decrement Function
-- Eliminates client-side Read-Then-Write TOCTOU race conditions.
CREATE OR REPLACE FUNCTION public.decrement_product_stock(p_id UUID, p_deduct NUMERIC)
RETURNS JSON AS $$
DECLARE
    v_new_stock NUMERIC;
BEGIN
    IF p_deduct <= 0 THEN
        RETURN json_build_object('success', false, 'error', 'Deduction amount must be positive');
    END IF;

    UPDATE public.products
    SET total_base_pieces = GREATEST(0, COALESCE(total_base_pieces, 0) - p_deduct)
    WHERE id = p_id
    RETURNING total_base_pieces INTO v_new_stock;

    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Product not found');
    END IF;

    RETURN json_build_object('success', true, 'new_stock', v_new_stock);
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.decrement_product_stock(UUID, NUMERIC) TO anon, authenticated, service_role;

-- 2. Secure booker_locations policies (Restrict DELETE to Admins only)
DROP POLICY IF EXISTS "Allow public delete to booker_locations" ON public.booker_locations;

CREATE POLICY "Admins can delete booker locations" ON public.booker_locations
    FOR DELETE USING (
        COALESCE(public.get_user_role(), '') = 'admin'
    );
