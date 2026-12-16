import test from "node:test";
import assert from "node:assert/strict";
import {hasPermission,canManageClass,canReadAttempt,canEditAttemptScore} from "../pro/assets/js/permissions.mjs";

const teacher={uid:"t-1",role:"teacher"};
const student={uid:"s-1",role:"student"};
const admin={uid:"a-1",role:"admin"};
const klass={id:"c-1",teacherUids:["t-1"]};
const attempt={id:"at-1",studentUid:"s-1",classId:"c-1"};

test("role permission lists are explicit and deny unknown roles",()=>{
  assert.equal(hasPermission("teacher","assignments.create"),true);
  assert.equal(hasPermission("student","assignments.create"),false);
  assert.equal(hasPermission("unknown","classes.manage"),false);
  assert.equal(hasPermission("admin","roles.assign"),true);
});
test("only assigned teacher or admin can manage a class",()=>{
  assert.equal(canManageClass(teacher,klass),true);
  assert.equal(canManageClass({uid:"t-2",role:"teacher"},klass),false);
  assert.equal(canManageClass(student,klass),false);
  assert.equal(canManageClass(admin,klass),true);
});
test("student can read only their own attempt",()=>{
  assert.equal(canReadAttempt(student,attempt),true);
  assert.equal(canReadAttempt({uid:"s-2",role:"student"},attempt),false);
});
test("teacher can read attempts only for a class they manage",()=>{
  assert.equal(canReadAttempt(teacher,attempt,klass),true);
  assert.equal(canReadAttempt({uid:"t-2",role:"teacher"},attempt,klass),false);
  assert.equal(canReadAttempt(teacher,{...attempt,classId:"c-2"},klass),false);
});
test("only trusted admin role can edit official scores in this UI policy",()=>{
  assert.equal(canEditAttemptScore(admin),true);
  assert.equal(canEditAttemptScore(teacher),false);
  assert.equal(canEditAttemptScore(student),false);
  assert.equal(canEditAttemptScore({uid:"a-2",role:"admin"}),true);
});
