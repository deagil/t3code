// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "~/components/ui/menu";

export function Default() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Actions</MenuTrigger>
      <MenuPopup>
        <MenuItem>Rename</MenuItem>
        <MenuItem>Duplicate</MenuItem>
        <MenuSeparator />
        <MenuItem>Delete</MenuItem>
      </MenuPopup>
    </Menu>
  );
}

export function Checkboxes() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>View</MenuTrigger>
      <MenuPopup>
        <MenuCheckboxItem defaultChecked>Sidebar</MenuCheckboxItem>
        <MenuCheckboxItem>Minimap</MenuCheckboxItem>
      </MenuPopup>
    </Menu>
  );
}
