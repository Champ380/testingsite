import { supabase } from "./supabase.js";

const loader = document.getElementById("page_loader");

    // SELECT ALL LINKS
    const links = document.querySelectorAll("a[href]");

    links.forEach(link => {

        link.addEventListener("click", function (e) {

            const href = this.getAttribute("href");

            // IGNORE EMPTY LINKS
            if (
                href &&
                href !== "#" &&
                !href.startsWith("javascript") &&
                !this.hasAttribute("target")
            ) {

                loader.classList.remove("hidden");
                loader.classList.add("flex");
            }
        });
    });

    // HIDE LOADER WHEN PAGE FINISHES LOADING
    window.addEventListener("pageshow", () => {

        loader.classList.add("hidden");
        loader.classList.remove("flex");
    });