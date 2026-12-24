DROP POLICY "Enable delete for authenticated users on projects" ON public.projects;
DROP POLICY "Enable insert for authenticated users on projects" ON public.projects;
DROP POLICY "Enable select for authenticated users on projects" ON public.projects;
DROP POLICY "Enable update for authenticated users on projects" ON public.projects;
DROP POLICY "Owner bisa mengupdate anggota tim" ON public.team_members;
CREATE POLICY "owner ubah role anggota tim" ON public.team_members FOR UPDATE TO authenticated
USING (public.is_team_owner(team_id))
WITH CHECK (public.is_team_owner(team_id));
