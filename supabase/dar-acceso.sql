-- Primero creá la cuenta en Supabase > Authentication > Users > Add user.
-- Después cambiá el email de abajo por el de esa cuenta y ejecutá.
insert into public.administradores (user_id)
select id from auth.users where email = 'CAMBIAR@ejemplo.com'
on conflict do nothing
returning user_id; -- si no devuelve ninguna fila, el email no coincide (o ya tenía acceso)
