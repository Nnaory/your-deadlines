import { signOut } from "./(auth)/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className="rounded-md border px-3 py-2 text-sm">
        Log out
      </button>
    </form>
  );
}
