<script lang="ts">
  import { page } from "$app/state";
  import { m } from "#lib/paraglide/messages.js";
  import aether0 from "#lib/media/backgrounds/aether0.png";
  import aether1 from "#lib/media/backgrounds/aether1.png";
  import aether2 from "#lib/media/backgrounds/aether2.png";
  import aether3 from "#lib/media/backgrounds/aether3.png";
  import you0 from "#lib/media/backgrounds/you0.png";
  import you1 from "#lib/media/backgrounds/you1.png";
  import you2 from "#lib/media/backgrounds/you2.png";
  import dormant0 from "#lib/media/backgrounds/dormant0.png";
  import forest0 from "#lib/media/backgrounds/sot0.png";
  import somewhere0 from "#lib/media/backgrounds/sot1.png";
  import madelineTheo0 from "#lib/media/backgrounds/madelineandtheo0.png";
  import { onMount } from "svelte";
  import { Toaster } from "svelte-sonner";
  import { afterNavigate, beforeNavigate } from "$app/navigation";
  import { getPVConfig } from "../api/pVoting.remote.js";

  let { children, data: _internal } = $props();
  const { user, judge, fetch } = $derived(_internal);

  const votingConfig = await getPVConfig();
  const isAdmin = $derived(judge.roles.includes(`admin`));
  const isFinalistAdmin = $derived(judge.roles.includes(`finalist-admin`));
  
  const isSort = $derived(judge.roles.includes(`sort`));
  const isJudge = $derived(judge.roles.includes(`judge`));
  const hasPublicVotingStarted = new Date(votingConfig?.config.votingStartDate) <= new Date() && votingConfig?.config.votingEnabled;

  let links = $derived([
    { enabled: !hasPublicVotingStarted, href: "/", text: m[`judging.navigation.submissionForm`]() },
    { enabled: true, href: "/judging", text: m[`judging.navigation.home`]() },
    { enabled: isSort || isAdmin, href: "/judging/sort", text: m[`judging.navigation.sort`]() },
    { enabled: isJudge || isAdmin, href: "/judging/judge", text: m[`judging.navigation.judge`]() },
    { enabled: hasPublicVotingStarted, href: "/voting", text: m[`judging.navigation.finalists`]() },
    { enabled: isFinalistAdmin, href: "/voting/admin", text: `Finalist Admin` },
    { enabled: false, href: "/render", text: m[`judging.navigation.renderer`]() },
    { enabled: isAdmin, href: "/judging/admin", text: m[`judging.navigation.admin`]() },
  ]);

  let backgrounds = [
    //{ name: `Aether`, url: aether0, credit: `743⁺Aether*✧ ˳ ⁎ ¹¹¹} ⁺ . ˳ by Swifter` },
    { name: `Aether 2`, url: aether1, credit: `743⁺Aether*✧ ˳ ⁎ ¹¹¹} ⁺ . ˳ by Swifter` },
    { name: `Aether 3`, url: aether2, credit: `743⁺Aether*✧ ˳ ⁎ ¹¹¹} ⁺ . ˳ by Swifter` },
    { name: `Aether 4`, url: aether3, credit: `743⁺Aether*✧ ˳ ⁎ ¹¹¹} ⁺ . ˳ by Swifter` },
    { name: `You`, url: you0, credit: `you by Swifter` },
    { name: `You 2`, url: you1, credit: `you by Swifter` },
    { name: `You 3`, url: you2, credit: `you by Swifter` },
    { name: `Lily's Outlook`, url: dormant0, credit: `Dormant by Swifter` },
    { name: `Forest`, url: forest0, credit: `Somewhere Out There by Swifter` },
    { name: `Shore`, url: somewhere0, credit: `Somewhere Out There by Swifter` },
    { name: `Madeline and Theo`, url: madelineTheo0, credit: `Madeline and Theo by nasafrasa` },
  ];

  let currentBackgroundName = $state(`None`);
  let currentBackgroundUrl = $derived.by(() => {
    if (currentBackgroundName == `Default`) {
      let randomIndex = Math.floor(Math.random() * backgrounds.length);
      return backgrounds[randomIndex].url;
    } else {
      let background = backgrounds.find((bg) => bg.name === currentBackgroundName);
      if (background) {
        return background.url;
      } else {
        return ``;
      }
    }
  });

  let roleClass = $derived.by(() => {
    if (judge.roles.includes(`admin`)) {
      return `admin-glow-ani`;
    } else if (judge.roles.includes(`sort`)) {
      return `sort-glow-ani`;
    } else if (judge.roles.includes(`judge`)) {
      return `judge-glow-ani`;
    } else {
      return ``;
    }
  });

  onMount(() => {
    currentBackgroundName = localStorage.getItem(`judgingBackground`) ?? `You`;
  });

  $effect(() => {
    if (currentBackgroundUrl === ``) {
      currentBackgroundName = `Default`;
    }
    localStorage.setItem(`judgingBackground`, currentBackgroundName);
  });

  let isNavigating = $state(false);

  beforeNavigate(({ shallow, type }) => {
    if (shallow && type === "goto") return;

    isNavigating = true;
  });

  afterNavigate(({ shallow, type }) => {
    if (shallow && type === "goto") return;

    isNavigating = false;
  });
</script>

<div class="fixed -z-50 h-full w-full bg-black"></div>
<div class="fixed -z-49 h-full w-full bg-cover bg-center bg-no-repeat blur-md" style="background-image: url({currentBackgroundUrl});"></div>

<div class="basebody">
  {#if isNavigating}
    <div class="fixed top-0 left-0 z-50 h-1 w-full bg-linear-to-r from-[#8e28e2] via-[#DC2DE2] to-[#8e28e2] motion-safe:animate-pulse"></div>
  {/if}
  <nav>
    <ul class="m-2 flex flex-row items-center justify-center gap-2 rounded-md bg-black/70 p-1 px-2 text-white">
      {#each links as link}
        {let isActive = $derived.by(() => {
          let path = page.url.pathname.split(`/`);
          path[2] == `judge` ? path.pop() : void 0;
          return path?.join(`/`).endsWith(link.href);
        })}
        <li class="rounded-md p-2 transition-colors duration-150 hover:bg-white/20">
          {#if link.enabled}
            <a class={`${isActive ? "text-yellow-500" : "text-white"}`} href={link.href}>{link.text}</a>
          {:else}
            <span class="text-white/50">{link.text}</span>
          {/if}
        </li>
      {/each}
      <div class="h-8 w-0.5 bg-white/50 not-sm:hidden"></div>
      <li class="not-sm:hidden">
        <select class="bg-black/70 text-white" bind:value={currentBackgroundName}>
          <option value="Default">Random Background</option>
          {#each backgrounds as background}
            <option value={background.name}>{background.name}</option>
          {/each}
        </select>
      </li>
      <div class="h-8 w-0.5 bg-white/50 not-sm:hidden"></div>
      <div class="flex flex-row items-center gap-2">
        <img src={user.avatarUrl} alt="User Avatar" class="h-8 w-8 rounded-full" />
        <p class={roleClass}>{user.username}</p>
        <a class="rounded-md p-2 transition-colors duration-150 hover:bg-white/20" href="/api/auth/logout">Logout</a>
      </div>
    </ul>
  </nav>
  <div class="mb-16">
    {@render children()}
  </div>
  <footer class="fixed bottom-0 left-0 mb-6 w-full py-2 text-center text-white/50 text-shadow-md">
    <p class="text-sm">Background Credit: {backgrounds.find((bg) => bg.url === currentBackgroundUrl)?.credit}</p>
  </footer>
</div>

<Toaster theme="dark" />

<style>
  .basebody {
    font-family: "Lato", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
  }

  .admin-glow-ani {
    color: #fff;
    font-weight: bold;
    animation: pink-aura-pulse 10s infinite alternate ease-in-out;
  }

  .judge-glow-ani {
    color: #fff;
    font-weight: bold;
    animation: blue-aura-pulse 10s infinite alternate ease-in-out;
  }

  .sort-glow-ani {
    color: #fff;
    font-weight: bold;
    animation: green-aura-pulse 10s infinite alternate ease-in-out;
  }

  @keyframes pink-aura-pulse {
    0% {
      text-shadow:
        3px 0 8px #5900ff,
        0 3px 10px #ff0000,
        0 0 7px #660066,
        0 0 20px #ff006f,
        0 0 20px #ff33cc,
        0 0 20px #660066;
    }
    50% {
      text-shadow:
        0 3px 4px #ff006f,
        -3px 0 8px #ff33cc,
        -3px 0 9px #660066,
        0 0 20px #ff006f,
        0 0 20px #ff33cc,
        0 0 20px #660066;
    }
    100% {
      text-shadow:
        -3px 0 6px #ff00ea,
        0 3px 12px #ff0095,
        3px 0 12px #660066,
        0 0 20px #bb165d,
        0 0 20px #9d0aff,
        0 0 20px #a30ba3;
    }
  }

  @keyframes blue-aura-pulse {
    0% {
      text-shadow:
        3px 0 8px #0000ff,
        0 3px 10px #00ffff,
        0 0 7px #006666,
        0 0 20px #4f7cfa,
        0 0 20px #004cff,
        0 0 20px #000766;
    }
    50% {
      text-shadow:
        0 3px 4px #0040ff,
        -3px 0 8px #0077ff,
        -3px 0 9px #006666,
        0 0 20px #09489c,
        0 0 20px #005eff,
        0 0 20px #006666;
    }
    100% {
      text-shadow:
        -3px 0 6px #00ffff,
        0 3px 12px #00ffff,
        3px 0 12px #006666,
        0 0 20px #00ffff,
        0 0 20px #00ffff,
        0 0 20px #006666;
    }
  }

  @keyframes green-aura-pulse {
    0% {
      text-shadow:
        3px 0 8px #00ff00,
        0 3px 10px #00ffcc,
        0 0 7px #006600,
        0 0 20px #00ff66,
        0 0 20px #00ff33,
        0 0 20px #006600;
    }
    50% {
      text-shadow:
        0 3px 4px #00ff66,
        -3px 0 8px #00ff33,
        -3px 0 9px #006600,
        0 0 20px #00ff66,
        0 0 20px #00ff33,
        0 0 20px #006600;
    }
    100% {
      text-shadow:
        -3px 0 6px #00ff99,
        0 3px 12px #00ff66,
        3px 0 12px #006600,
        0 0 20px #00ff66,
        0 0 20px #00ff33,
        0 0 20px #006600;
    }
  }
</style>
