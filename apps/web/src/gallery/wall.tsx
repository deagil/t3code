// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import type { ReactNode } from "react";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Kbd } from "~/components/ui/kbd";
import { Label } from "~/components/ui/label";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "~/components/ui/menu";
import { Popover, PopoverPopup, PopoverTrigger } from "~/components/ui/popover";
import { Switch } from "~/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { Tooltip, TooltipPopup, TooltipTrigger } from "~/components/ui/tooltip";

export default function Wall() {
  return (
    <div className="mx-auto grid max-w-[100rem] gap-10">
      <h1 className="sr-only">Overview</h1>
      <div className="gap-4 *:mb-4 *:break-inside-avoid @2xl:columns-2 @5xl:columns-3 @min-[88rem]:columns-4">
        <Panel title="Controls">
          <div className="flex flex-wrap gap-2">
            <Button>Save</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Switch defaultChecked aria-label="Notifications" />
            <Checkbox defaultChecked aria-label="Remember" />
            <Badge>New</Badge>
            <Kbd>⌘K</Kbd>
          </div>
        </Panel>
        <Panel title="Places">
          <ToggleGroup defaultValue={["inbox"]}>
            <ToggleGroupItem value="inbox">Inbox</ToggleGroupItem>
            <ToggleGroupItem value="archive">Archive</ToggleGroupItem>
            <ToggleGroupItem value="sent">Sent</ToggleGroupItem>
          </ToggleGroup>
        </Panel>
        <Panel title="Invite">
          <div className="grid gap-2">
            <Label htmlFor="gallery-email">Email</Label>
            <Input id="gallery-email" placeholder="dylan@example.com" />
            <Button>Send invite</Button>
          </div>
        </Panel>
        <Panel title="Menus">
          <div className="flex flex-wrap gap-2">
            <Menu>
              <MenuTrigger render={<Button variant="outline" />}>Open menu</MenuTrigger>
              <MenuPopup>
                <MenuItem>Rename</MenuItem>
                <MenuItem>Duplicate</MenuItem>
                <MenuItem>Delete</MenuItem>
              </MenuPopup>
            </Menu>
            <Popover>
              <PopoverTrigger render={<Button variant="outline" />}>Popover</PopoverTrigger>
              <PopoverPopup>A short note beside the control.</PopoverPopup>
            </Popover>
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" />}>Hover</TooltipTrigger>
              <TooltipPopup>Tooltip</TooltipPopup>
            </Tooltip>
            <Dialog>
              <DialogTrigger render={<Button variant="outline" />}>Dialog</DialogTrigger>
              <DialogPopup>
                <DialogHeader>
                  <DialogTitle>Archive thread</DialogTitle>
                  <DialogDescription>This hides the thread from the sidebar.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline">Cancel</Button>
                  <Button>Archive</Button>
                </DialogFooter>
              </DialogPopup>
            </Dialog>
          </div>
        </Panel>
        <Panel title="Empty">
          <p className="text-sm text-muted-foreground">
            No threads yet. Start one from the composer.
          </p>
        </Panel>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 text-sm text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}
